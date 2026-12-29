import { createParser, type CrumbsLayout } from '@anuraghq/crumbs/parser';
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

export const themeNames = ['everyday', 'diwali', 'christmas'] as const;
export const slotNames = ['top', 'bottom'] as const;

export type Block = z.infer<typeof blockSchema>;
export type ThemeName = (typeof themeNames)[number];
export type SlotName = (typeof slotNames)[number];
export type Layout = CrumbsLayout<Block, ThemeName, SlotName>;

/** The contract shared by the app, the dashboard and the server. No React in this file. */
export const parseLayout = createParser<Block, ThemeName, SlotName>({
  version: SCHEMA_VERSION,
  themes: themeNames,
  slots: slotNames,
  blockSchema,
  blockTypes: blockSchema.options.map((option) => option.shape.type.value),
});
