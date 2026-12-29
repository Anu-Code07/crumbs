import { z } from 'zod';

type Fields = z.ZodRawShape;
type BlockFields = Record<string, Fields>;

/** Every block by its type. A container also has children, which can be any block. */
type BlocksFrom<Leaves extends BlockFields, Containers extends BlockFields> = {
  [T in keyof Leaves & string]: { id: string; type: T } & z.infer<z.ZodObject<Leaves[T]>>;
} & {
  [T in keyof Containers & string]: { id: string; type: T } & z.infer<
    z.ZodObject<Containers[T]>
  > & {
      children: ValueOf<BlocksFrom<Leaves, Containers>>[];
    };
};
type ValueOf<T> = T[keyof T];

/** A whole screen: published, rolled back and themed as one. */
type Layout<B, Theme extends string, Slot extends string> = {
  theme: Theme;
  slots: Record<Slot, B[]>;
};

export type SkipReason = 'unknown-slot' | 'unknown-type' | 'invalid' | 'duplicate-id' | 'too-deep';
/**
 * What was dropped and why, so the host can log it. The path leads through containers:
 * [2, 0] is the first child of the slot's third block. An empty path means the whole slot.
 */
export type Skipped = { slot: string; path: number[]; id?: string; reason: SkipReason };

type ParseResult<B, Theme extends string, Slot extends string> = {
  layout: Layout<B, Theme, Slot>;
  skipped: Skipped[];
};

/** What the server may send. Holds no React, so a server or dashboard can use it too. */
export type Schema<
  Blocks extends Record<string, { id: string; type: string }>,
  Theme extends string,
  Slot extends string,
> = {
  version: number;
  themes: readonly [Theme, ...Theme[]];
  slots: readonly Slot[];
  /** Checks one block, for example while someone edits it. */
  block: z.ZodType<Blocks[keyof Blocks]>;
  /**
   * Turns untrusted data into a layout the app can trust. Returns null when the data isn't a
   * layout, is for a newer app, or is too damaged; fall back to an older layout then.
   */
  parse(input: unknown): ParseResult<Blocks[keyof Blocks], Theme, Slot> | null;
};

// "any" lets these helpers accept every schema. What they return is exact.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type AnySchema = Schema<any, any, any>;

/** The blocks of a schema by type. */
export type BlocksOf<S extends AnySchema> =
  S extends Schema<infer Blocks, string, string> ? Blocks : never;
/** One block, or any block when no type is given. */
export type BlockOf<
  S extends AnySchema,
  T extends keyof BlocksOf<S> = keyof BlocksOf<S>,
> = BlocksOf<S>[T];
export type ThemeOf<S extends AnySchema> = S['themes'][number];
export type SlotOf<S extends AnySchema> = S['slots'][number];
/** The layout that schema.parse returns. */
export type LayoutOf<S extends AnySchema> = Layout<BlockOf<S>, ThemeOf<S>, SlotOf<S>>;

/** Far deeper than any real design, and shallow enough to never exhaust the stack. */
const MAX_DEPTH = 10;

/**
 * Describes a server-driven screen. Every block gets an "id" and a "type" by itself;
 * list only its own fields. A container also gets "children", which hold any other blocks.
 */
export function defineSchema<
  const Leaves extends BlockFields,
  const Theme extends string,
  const Slot extends string,
  // No containers unless some are given.
  const Containers extends BlockFields = Record<never, never>,
>({
  version,
  themes,
  slots,
  blocks: leaves,
  containers = {} as Containers,
}: {
  /** Raise this when a format change would make an older app misread a layout. */
  version: number;
  /** The first theme stands in for one this app doesn't know. */
  themes: readonly [Theme, ...Theme[]];
  slots: readonly Slot[];
  blocks: Leaves;
  containers?: Containers;
}): Schema<BlocksFrom<Leaves, Containers>, Theme, Slot> {
  type Block = ValueOf<BlocksFrom<Leaves, Containers>>;

  const clash = Object.keys(containers).find((type) => Object.hasOwn(leaves, type));
  if (clash) throw new Error(`"${clash}" is both a block and a container`);

  /** "children" decides whether checking a container also checks what is inside it. */
  const blockWith = (children: z.ZodType) => {
    const variant = (type: string, fields: Fields, extra: Fields = {}) => {
      const base = { id: z.string().min(1), type: z.literal(type) };
      return z.object({ ...base, ...fields, ...base, ...extra });
    };
    const [first, ...rest] = [
      ...Object.entries(leaves).map(([type, fields]) => variant(type, fields)),
      ...Object.entries(containers).map(([type, fields]) => variant(type, fields, { children })),
    ];
    if (!first) throw new Error('defineSchema needs at least one block');
    return z.discriminatedUnion('type', [first, ...rest]);
  };
  // The parser walks into children itself, so one bad child doesn't take its container down.
  const shallow = blockWith(z.array(z.unknown()));
  // Zod can't follow a union built from a list, so the exact type is restored here.
  const block = blockWith(z.lazy(() => z.array(block))) as unknown as z.ZodType<Block>;

  const envelope = z.object({
    schemaVersion: z.number().int().min(1).max(version),
    theme: z.string(),
    slots: z.record(z.string(), z.unknown()),
  });
  const knownTypes: ReadonlySet<string> = new Set([
    ...Object.keys(leaves),
    ...Object.keys(containers),
  ]);
  const knownSlots: ReadonlySet<string> = new Set(slots);

  const describeSkip = (raw: unknown): Pick<Skipped, 'id' | 'reason'> => {
    if (typeof raw !== 'object' || raw === null) return { reason: 'invalid' };
    const { id, type } = raw as { id?: unknown; type?: unknown };
    const reason = typeof type === 'string' && !knownTypes.has(type) ? 'unknown-type' : 'invalid';
    return typeof id === 'string' ? { id, reason } : { reason };
  };

  const parse = (input: unknown): ParseResult<Block, Theme, Slot> | null => {
    const outer = envelope.safeParse(input);
    if (!outer.success) return null;

    const skipped: Skipped[] = [];
    const seen = new Set<string>();

    const parseBlocks = (raws: unknown[], slot: Slot, parents: number[]): Block[] =>
      raws.flatMap((raw, index) => {
        const path = [...parents, index];
        if (path.length > MAX_DEPTH) {
          skipped.push({ slot, path, reason: 'too-deep' });
          return [];
        }
        const parsed = shallow.safeParse(raw);
        if (!parsed.success) {
          skipped.push({ slot, path, ...describeSkip(raw) });
          return [];
        }
        const { id, type } = parsed.data;
        if (seen.has(id)) {
          skipped.push({ slot, path, id, reason: 'duplicate-id' });
          return [];
        }
        seen.add(id);
        if (!Object.hasOwn(containers, type)) return [parsed.data as Block];
        const { children } = parsed.data as unknown as { children: unknown[] };
        return [
          { ...parsed.data, children: parseBlocks(children, slot, path) } as unknown as Block,
        ];
      });

    const parseSlot = (slot: Slot): Block[] => {
      const raws = outer.data.slots[slot];
      if (raws === undefined) return [];
      if (Array.isArray(raws)) return parseBlocks(raws, slot, []);
      skipped.push({ slot, path: [], reason: 'invalid' });
      return [];
    };

    const filled = Object.fromEntries(slots.map((slot) => [slot, parseSlot(slot)])) as Record<
      Slot,
      Block[]
    >;
    for (const slot of Object.keys(outer.data.slots)) {
      if (!knownSlots.has(slot)) skipped.push({ slot, path: [], reason: 'unknown-slot' });
    }
    if (!isUsable(seen.size, skipped)) return null;

    const theme = themes.find((name) => name === outer.data.theme) ?? themes[0];
    return { layout: { theme, slots: filled }, skipped };
  };

  return { version, themes, slots, block, parse };
}

/**
 * Broken blocks mean someone published a mistake, so past half we prefer an older layout.
 * Unknown types and slots only mean this app is old, so they don't count as damage.
 */
function isUsable(good: number, skipped: Skipped[]): boolean {
  const broken = skipped.filter((skip) => skip.reason === 'invalid').length;
  return good > 0 && broken <= good;
}
