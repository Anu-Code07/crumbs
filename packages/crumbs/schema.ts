import { z } from 'zod';

/** Fields the SDK adds itself, so a schema can't use these names. */
const reserved = ['id', 'type', 'children'] as const;
type Fields = z.ZodRawShape & { [name in (typeof reserved)[number]]?: never };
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
export type Skipped = {
  slot: string;
  path: number[];
  id?: string;
  reason: SkipReason;
  /** For a developer: which block, where, and what is wrong with it. */
  message: string;
};

export type RefusalReason = 'not-a-layout' | 'newer-version' | 'too-damaged' | 'empty';

export type ParseResult<L> =
  | { ok: true; layout: L; skipped: Skipped[] }
  | { ok: false; reason: RefusalReason; skipped: Skipped[] };

/** What the server may send. Holds no React, so a server or dashboard can use it too. */
export type Schema<
  Blocks extends Record<string, { id: string; type: string }>,
  Theme extends string,
  Slot extends string,
> = {
  version: number;
  themes: readonly [Theme, ...Theme[]];
  slots: readonly Slot[];
  /** Each block's own fields by type, so an editor can build its form from them. */
  fields: { readonly [T in keyof Blocks & string]: z.ZodRawShape };
  /** Checks one block, for example while someone edits it. */
  block: z.ZodType<Blocks[keyof Blocks]>;
  /**
   * Turns untrusted data into a layout the app can trust. Never throws. When it refuses,
   * the reason says why; fall back to an older layout then.
   */
  parse(input: unknown): ParseResult<Layout<Blocks[keyof Blocks], Theme, Slot>>;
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

/** How many blocks deep a layout may nest: far past any real design, and safe for the stack. */
export const MAX_DEPTH = 10;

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
  for (const [type, fields] of [...Object.entries(leaves), ...Object.entries(containers)]) {
    const taken = reserved.find((name) => Object.hasOwn(fields, name));
    if (taken) throw new Error(`"${type}" can't have a field called "${taken}"; Crumbs adds it`);
  }

  /** "children" decides whether checking a container also checks what is inside it. */
  const blockWith = (children: z.ZodType) => {
    const variant = (type: string, fields: z.ZodRawShape) =>
      z.object({ id: z.string().min(1), type: z.literal(type), ...fields });
    const [first, ...rest] = [
      ...Object.entries(leaves).map(([type, fields]) => variant(type, fields)),
      ...Object.entries(containers).map(([type, fields]) =>
        variant(type, { ...(fields as z.ZodRawShape), children }),
      ),
    ];
    if (!first) throw new Error('defineSchema needs at least one block');
    return z.discriminatedUnion('type', [first, ...rest]);
  };
  // The parser walks into children itself, so one bad child doesn't take its container down.
  const shallow = blockWith(z.array(z.unknown()));
  // Zod can't follow a union built from a list, so the exact type is restored here.
  const strict = blockWith(z.lazy(() => z.array(strict)));
  const block = z
    .unknown()
    .refine((input) => !isTooDeep(input), `Blocks can nest ${MAX_DEPTH} deep at most`)
    .pipe(strict) as unknown as z.ZodType<Block>;

  /** A schema's own checks may throw on data they didn't expect. That is a broken block, not a crash. */
  const checkBlock = (raw: unknown) => {
    try {
      const { data, error } = shallow.safeParse(raw);
      return { data, problem: error ? wordsFor(error.issues) : '' };
    } catch (error) {
      return { data: undefined, problem: `a check in the schema threw: ${String(error)}` };
    }
  };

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

  const describeSkip = (
    raw: unknown,
    where: string,
    problem: string,
  ): Pick<Skipped, 'id' | 'reason' | 'message'> => {
    const { id, type } = (raw ?? {}) as { id?: unknown; type?: unknown };
    const unknown = typeof type === 'string' && !knownTypes.has(type);
    return {
      ...(typeof id === 'string' && { id }),
      reason: unknown ? 'unknown-type' : 'invalid',
      message: `${nameOf(raw)} at ${where}: ${
        unknown ? `this app's schema has no block called "${type}"` : problem
      }`,
    };
  };

  const parse = (input: unknown): ParseResult<Layout<Block, Theme, Slot>> => {
    // Checked first, because a newer format may not look like a layout to this app at all.
    if (versionOf(input) > version) return { ok: false, reason: 'newer-version', skipped: [] };
    const outer = envelope.safeParse(input);
    if (!outer.success) return { ok: false, reason: 'not-a-layout', skipped: [] };

    const skipped: Skipped[] = [];
    const seen = new Set<string>();

    const parseBlocks = (raws: unknown[], slot: Slot, parents: number[]): Block[] =>
      raws.flatMap((raw, index) => {
        const path = [...parents, index];
        const where = `${slot}[${path.join('][')}]`;
        if (path.length > MAX_DEPTH) {
          skipped.push({
            slot,
            path,
            reason: 'too-deep',
            message: `${nameOf(raw)} at ${where}: blocks can nest ${MAX_DEPTH} deep at most`,
          });
          return [];
        }
        const { data: parsed, problem } = checkBlock(raw);
        if (!parsed) {
          skipped.push({ slot, path, ...describeSkip(raw, where, problem) });
          return [];
        }
        const { id, type } = parsed;
        if (seen.has(id)) {
          skipped.push({
            slot,
            path,
            id,
            reason: 'duplicate-id',
            message: `${nameOf(raw)} at ${where}: another block already has this id`,
          });
          return [];
        }
        seen.add(id);
        if (!Object.hasOwn(containers, type)) return [parsed as unknown as Block];
        const { children } = parsed as unknown as { children: unknown[] };
        return [{ ...parsed, children: parseBlocks(children, slot, path) } as unknown as Block];
      });

    const parseSlot = (slot: Slot): Block[] => {
      const raws = outer.data.slots[slot];
      if (raws === undefined) return [];
      if (Array.isArray(raws)) return parseBlocks(raws, slot, []);
      const message = `Slot "${slot}" must be a list of blocks`;
      skipped.push({ slot, path: [], reason: 'invalid', message });
      return [];
    };

    const filled = Object.fromEntries(slots.map((slot) => [slot, parseSlot(slot)])) as Record<
      Slot,
      Block[]
    >;
    for (const slot of Object.keys(outer.data.slots)) {
      if (knownSlots.has(slot)) continue;
      const message = `This app's schema has no slot called "${slot}"`;
      skipped.push({ slot, path: [], reason: 'unknown-slot', message });
    }
    const reason = whyUnusable(seen.size, skipped);
    if (reason) return { ok: false, reason, skipped };

    const theme = themes.find((name) => name === outer.data.theme) ?? themes[0];
    return { ok: true, layout: { theme, slots: filled }, skipped };
  };

  const fields = { ...leaves, ...containers } as unknown as Schema<
    BlocksFrom<Leaves, Containers>,
    Theme,
    Slot
  >['fields'];
  return { version, themes, slots, fields, block, parse };
}

/** 'coupon "offer"', or as much of that as can be read. */
function nameOf(raw: unknown): string {
  const { id, type } = (raw ?? {}) as { id?: unknown; type?: unknown };
  const name = typeof type === 'string' ? type : 'Block';
  return typeof id === 'string' ? `${name} "${id}"` : name;
}

const wordsFor = (issues: readonly z.core.$ZodIssue[]): string =>
  issues
    .map(({ path, message }) => (path.length > 0 ? `${path.join('.')}: ${message}` : message))
    .join('; ');

const versionOf = (input: unknown): number => {
  const found = (input as { schemaVersion?: unknown } | null)?.schemaVersion;
  return typeof found === 'number' ? found : 0;
};

/** Walks level by level instead of recursing, so it can't run out of stack itself. */
function isTooDeep(input: unknown): boolean {
  let level = [input];
  for (let depth = 0; level.length > 0; depth += 1) {
    if (depth === MAX_DEPTH) return true;
    level = level.flatMap((block) => {
      const children = (block as { children?: unknown } | null)?.children;
      return Array.isArray(children) ? children : [];
    });
  }
  return false;
}

/**
 * Broken blocks mean someone published a mistake, so past half we prefer an older layout.
 * Unknown types and slots only mean this app is old, so they don't count as damage.
 */
function whyUnusable(good: number, skipped: Skipped[]): RefusalReason | null {
  const broken = skipped.filter((skip) => skip.reason === 'invalid').length;
  if (broken > good) return 'too-damaged';
  return good === 0 ? 'empty' : null;
}
