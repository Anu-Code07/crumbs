import { z } from 'zod';

export type BaseBlock = { id: string; type: string };

/** A whole screen: published, rolled back and themed as one. */
export type CrumbsLayout<B extends BaseBlock, Theme extends string, Slot extends string> = {
  theme: Theme;
  slots: Record<Slot, B[]>;
};

export type SkipReason = 'unknown-slot' | 'unknown-type' | 'invalid' | 'duplicate-id';
/** What was dropped and why, so the host can log it. No index means the whole slot. */
export type Skipped = { slot: string; index?: number; id?: string; reason: SkipReason };

export type ParseResult<B extends BaseBlock, Theme extends string, Slot extends string> = {
  layout: CrumbsLayout<B, Theme, Slot>;
  skipped: Skipped[];
};

export type Parser<B extends BaseBlock, Theme extends string, Slot extends string> = (
  input: unknown,
) => ParseResult<B, Theme, Slot> | null;

type Config<B extends BaseBlock, Theme extends string, Slot extends string> = {
  /** Raise this when a format change would make an older app misread a layout. */
  version: number;
  /** The first theme stands in for one this app doesn't know. */
  themes: readonly [Theme, ...Theme[]];
  slots: readonly Slot[];
  blockSchema: z.ZodType<B>;
  blockTypes: readonly B['type'][];
};

/**
 * Builds the function that turns untrusted server data into a layout the app can trust.
 * It returns null when the data isn't a layout, is for a newer app, or is too damaged;
 * the caller then falls back to an older layout. It has no React, so a server can use it too.
 */
export function createParser<B extends BaseBlock, Theme extends string, Slot extends string>({
  version,
  themes,
  slots,
  blockSchema,
  blockTypes,
}: Config<B, Theme, Slot>): Parser<B, Theme, Slot> {
  const envelope = z.object({
    schemaVersion: z.number().int().min(1).max(version),
    theme: z.string(),
    slots: z.record(z.string(), z.unknown()),
  });
  const knownTypes: ReadonlySet<string> = new Set(blockTypes);
  const knownSlots: ReadonlySet<string> = new Set(slots);

  const describeSkip = (raw: unknown): Pick<Skipped, 'id' | 'reason'> => {
    if (typeof raw !== 'object' || raw === null) return { reason: 'invalid' };
    const { id, type } = raw as { id?: unknown; type?: unknown };
    const reason = typeof type === 'string' && !knownTypes.has(type) ? 'unknown-type' : 'invalid';
    return typeof id === 'string' ? { id, reason } : { reason };
  };

  return (input) => {
    const outer = envelope.safeParse(input);
    if (!outer.success) return null;

    const skipped: Skipped[] = [];
    const seen = new Set<string>();

    const parseSlot = (slot: Slot): B[] => {
      const raws = outer.data.slots[slot];
      if (raws === undefined) return [];
      if (!Array.isArray(raws)) {
        skipped.push({ slot, reason: 'invalid' });
        return [];
      }
      return raws.flatMap((raw: unknown, index) => {
        const parsed = blockSchema.safeParse(raw);
        if (!parsed.success) {
          skipped.push({ slot, index, ...describeSkip(raw) });
          return [];
        }
        if (seen.has(parsed.data.id)) {
          skipped.push({ slot, index, id: parsed.data.id, reason: 'duplicate-id' });
          return [];
        }
        seen.add(parsed.data.id);
        return [parsed.data];
      });
    };

    const blocks = Object.fromEntries(slots.map((slot) => [slot, parseSlot(slot)])) as Record<
      Slot,
      B[]
    >;
    for (const slot of Object.keys(outer.data.slots)) {
      if (!knownSlots.has(slot)) skipped.push({ slot, reason: 'unknown-slot' });
    }
    if (!isUsable(seen.size, skipped)) return null;

    const theme = themes.find((name) => name === outer.data.theme) ?? themes[0];
    return { layout: { theme, slots: blocks }, skipped };
  };
}

/**
 * Broken blocks mean someone published a mistake, so past half we prefer an older layout.
 * Unknown types and slots only mean this app is old, so they don't count as damage.
 */
function isUsable(good: number, skipped: Skipped[]): boolean {
  const broken = skipped.filter((skip) => skip.reason === 'invalid').length;
  return good > 0 && broken <= good;
}
