import { defineSchema, type BlockOf, type LayoutOf } from '@anuraghq/crumbs/schema';
import { z } from 'zod';
import { artNames } from './products';

const route = z.string().regex(/^\/(product|category|sale)\/[a-z0-9-]+$/);

/** The contract shared by the app, the dashboard and the server. No React in this file. */
export const schema = defineSchema({
  version: 1,
  themes: ['everyday', 'diwali', 'christmas'],
  slots: ['top', 'bottom'],
  blocks: {
    // Finished blocks: quick to use, always on brand.
    banner: {
      headline: z.string().min(1).max(40),
      art: z.enum(['doughnut', 'laddoos', 'gingerbread']),
      cta: z.object({ label: z.string().min(1).max(20), href: route }),
    },
    carousel: { categories: z.array(z.enum(['cakes', 'boxes', 'cookies'])).min(1) },
    grid: { productIds: z.array(z.string()).min(1).max(20) },
    coupon: {
      title: z.string().min(1).max(20),
      detail: z.string().max(40),
      code: z.string().regex(/^[A-Z0-9]{3,12}$/),
    },
    countdown: {
      label: z.string().min(1).max(24),
      endsAt: z.iso.datetime({ offset: true }),
    },
    text: { body: z.string().min(1).max(120) },

    // Pieces: put them in a group to make something new without an app release.
    heading: { text: z.string().min(1).max(60) },
    paragraph: { text: z.string().min(1).max(200) },
    picture: { art: z.enum(artNames), size: z.enum(['s', 'm', 'l']) },
    button: { label: z.string().min(1).max(20), href: route },
    product: { productId: z.string().min(1) },
  },
  containers: {
    // Named looks, not raw styles, so every theme stays readable and on brand.
    group: {
      direction: z.enum(['column', 'row']),
      background: z.enum(['none', 'card', 'accent', 'hero']),
    },
  },
});

export const { block: blockSchema, parse: parseLayout } = schema;
export const { version: SCHEMA_VERSION, themes: themeNames, slots: slotNames } = schema;

export type Block = BlockOf<typeof schema>;
export type BlockType = Block['type'];
export type Layout = LayoutOf<typeof schema>;
export type ThemeName = Layout['theme'];
export type SlotName = keyof Layout['slots'];
