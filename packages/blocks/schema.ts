import { z } from 'zod';

const route = z.string().regex(/^\/(product|category|sale)(\/[a-z0-9-]+)?$/);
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

const envelope = z.object({
  schemaVersion: z.number().int(),
  theme: z.string(),
  blocks: z.array(z.unknown()),
});

export type Block = z.infer<typeof blockSchema>;
export const themeNames = ['everyday', 'diwali', 'christmas'] as const;
export type ThemeName = (typeof themeNames)[number];
export type Layout = { theme: ThemeName; blocks: Block[] };
export type ParseResult = { layout: Layout; skipped: number };

/**
 * Returns null when the payload isn't a layout at all, or has no usable block.
 * The caller then falls back to the cached or bundled layout.
 */
export function parseLayout(input: unknown): ParseResult | null {
  const outer = envelope.safeParse(input);
  if (!outer.success) return null;

  const blocks: Block[] = [];
  const seen = new Set<string>();
  for (const raw of outer.data.blocks) {
    const parsed = blockSchema.safeParse(raw);
    if (!parsed.success || seen.has(parsed.data.id)) continue;
    seen.add(parsed.data.id);
    blocks.push(parsed.data);
  }
  if (blocks.length === 0) return null;

  // A theme this app version doesn't know falls back to everyday.
  const theme = themeNames.find((name) => name === outer.data.theme) ?? 'everyday';
  return { layout: { theme, blocks }, skipped: outer.data.blocks.length - blocks.length };
}
