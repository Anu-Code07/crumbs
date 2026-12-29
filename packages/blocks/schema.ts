import { z } from 'zod';

const route = z.string().regex(/^\/(product|category|sale)\/[a-z0-9-]+$/);
const base = { id: z.string().min(1) };

export const blockSchema = z.discriminatedUnion('type', [
  z.object({
    ...base,
    type: z.literal('banner'),
    headline: z.string().min(1).max(40),
    art: z.enum(['doughnut', 'laddoos', 'gingerbread']),
    cta: z.object({ label: z.string().min(1).max(20), href: route }),
  }),
  z.object({
    ...base,
    type: z.literal('carousel'),
    categories: z.array(z.enum(['cakes', 'boxes', 'cookies'])).min(1),
  }),
  z.object({
    ...base,
    type: z.literal('grid'),
    productIds: z.array(z.string()).min(1).max(20),
  }),
  z.object({
    ...base,
    type: z.literal('coupon'),
    title: z.string().min(1).max(20),
    detail: z.string().max(40),
    code: z.string().regex(/^[A-Z0-9]{3,12}$/),
  }),
  z.object({
    ...base,
    type: z.literal('countdown'),
    label: z.string().min(1).max(24),
    endsAt: z.iso.datetime({ offset: true }),
  }),
  z.object({ ...base, type: z.literal('text'), body: z.string().min(1).max(120) }),
]);

/** Raise this when a change to the format would make an older app misread a layout. */
export const SCHEMA_VERSION = 1;

const envelope = z.object({
  schemaVersion: z.number().int().min(1).max(SCHEMA_VERSION),
  theme: z.string(),
  blocks: z.array(z.unknown()),
});

export type Block = z.infer<typeof blockSchema>;
export const themeNames = ['everyday', 'diwali', 'christmas'] as const;
export type ThemeName = (typeof themeNames)[number];
export type Layout = { theme: ThemeName; blocks: Block[] };
export type SkipReason = 'unknown-type' | 'invalid' | 'duplicate-id';
/** Where the block sat in the payload and why it was dropped, so the host can log it. */
export type SkippedBlock = { index: number; id?: string; reason: SkipReason };
export type ParseResult = { layout: Layout; skipped: SkippedBlock[] };

const blockTypes: ReadonlySet<string> = new Set(
  blockSchema.options.map((option) => option.shape.type.value),
);

/**
 * Decides whether what survived parsing is worth showing. Returning false sends
 * the caller to the last good layout instead.
 *
 * TODO(developer): today one good block is enough, even if nine were skipped.
 */
export function isUsable(kept: Block[], _skipped: SkippedBlock[]): boolean {
  return kept.length > 0;
}

/**
 * Returns null when the payload isn't a layout, is written for a newer app, or isn't usable.
 * The caller then falls back to the cached or bundled layout.
 */
export function parseLayout(input: unknown): ParseResult | null {
  const outer = envelope.safeParse(input);
  if (!outer.success) return null;

  const blocks: Block[] = [];
  const skipped: SkippedBlock[] = [];
  const seen = new Set<string>();

  outer.data.blocks.forEach((raw, index) => {
    const parsed = blockSchema.safeParse(raw);
    if (!parsed.success) {
      skipped.push(describeSkip(raw, index));
    } else if (seen.has(parsed.data.id)) {
      skipped.push({ index, id: parsed.data.id, reason: 'duplicate-id' });
    } else {
      seen.add(parsed.data.id);
      blocks.push(parsed.data);
    }
  });
  if (!isUsable(blocks, skipped)) return null;

  // A theme this app version doesn't know falls back to everyday.
  const theme = themeNames.find((name) => name === outer.data.theme) ?? 'everyday';
  return { layout: { theme, blocks }, skipped };
}

function describeSkip(raw: unknown, index: number): SkippedBlock {
  if (typeof raw !== 'object' || raw === null) return { index, reason: 'invalid' };
  const { id, type } = raw as { id?: unknown; type?: unknown };
  const reason = typeof type === 'string' && !blockTypes.has(type) ? 'unknown-type' : 'invalid';
  return typeof id === 'string' ? { index, id, reason } : { index, reason };
}
