import { defineSchema, type BlockOf, type LayoutOf } from '@anuraghq/crumbs/schema';
import { z } from 'zod';
import { artNames } from './products';

/**
 * Hints for the dashboard's form, given with .meta(). All optional: without them a field is
 * labelled by its name and starts with a simple value.
 */
declare module 'zod' {
  interface GlobalMeta {
    label?: string;
    /** What a new block starts with. */
    example?: unknown;
    /** Words for the values of an enum. */
    names?: Record<string, string>;
    /** Choose from the shop's own products or links instead of typing. */
    choose?: 'product' | 'link';
    /** Types in capitals. */
    capitals?: boolean;
  }
}

const route = z
  .string()
  .regex(/^\/(product|category|sale)\/[a-z0-9-]+$/, 'Link to a product, category or sale')
  .meta({ choose: 'link', example: '/category/doughnuts' });
const productId = z.string().min(1).meta({ choose: 'product', example: 'strawberry-ring' });

/** The contract shared by the app, the dashboard and the server. No React in this file. */
export const schema = defineSchema({
  version: 1,
  themes: ['everyday', 'diwali', 'christmas'],
  slots: ['top', 'bottom'],
  blocks: {
    // Finished blocks: quick to use, always on brand.
    banner: {
      headline: z.string().min(1).max(40).meta({ example: 'Fresh from the oven' }),
      art: z.enum(['doughnut', 'laddoos', 'gingerbread']).meta({ label: 'Picture' }),
      cta: z.object({
        label: z.string().min(1).max(20).meta({ label: 'Button', example: 'Shop now' }),
        href: route.meta({ label: 'Button opens' }),
      }),
    },
    carousel: {
      categories: z
        .array(z.enum(['cakes', 'boxes', 'cookies']))
        .min(1)
        .meta({ label: 'Show' }),
    },
    grid: {
      productIds: z
        .array(z.string())
        .min(1)
        .max(20)
        .meta({
          label: 'Products',
          choose: 'product',
          example: ['strawberry-ring', 'pista-eclair'],
        }),
    },
    coupon: {
      title: z.string().min(1).max(20).meta({ example: '₹100 off' }),
      detail: z.string().max(40).meta({ example: 'On orders over ₹500' }),
      code: z
        .string()
        .regex(/^[A-Z0-9]{3,12}$/, 'Use 3 to 12 capital letters or numbers')
        .meta({ capitals: true, example: 'CRUMBS' }),
    },
    countdown: {
      label: z.string().min(1).max(24).meta({ example: 'Sale ends in' }),
      endsAt: z.iso.datetime({ offset: true }).meta({ label: 'Ends at (your local time)' }),
    },
    text: {
      body: z
        .string()
        .min(1)
        .max(120)
        .meta({ label: 'Text', example: 'Baked this morning, at your door by evening.' }),
    },

    // Pieces: put them in a group to make something new without an app release.
    heading: {
      text: z.string().min(1).max(60).meta({ label: 'Heading', example: 'Your new idea' }),
    },
    paragraph: {
      text: z
        .string()
        .min(1)
        .max(200)
        .meta({ label: 'Paragraph', example: 'Say a little more about it here.' }),
    },
    picture: {
      art: z.enum(artNames).meta({ label: 'Picture' }),
      size: z
        .enum(['s', 'm', 'l'])
        .meta({ example: 'm', names: { s: 'Small', m: 'Medium', l: 'Large' } }),
    },
    button: {
      label: z.string().min(1).max(20).meta({ example: 'Take a look' }),
      href: route.meta({ label: 'Opens' }),
    },
    product: { productId: productId.meta({ label: 'Product' }) },
  },
  containers: {
    // Named looks, not raw styles, so every theme stays readable and on brand.
    group: {
      direction: z
        .enum(['column', 'row'])
        .meta({ label: 'Arrange', names: { column: 'Top to bottom', row: 'Side by side' } }),
      background: z
        .enum(['none', 'card', 'accent', 'hero'])
        .meta({ example: 'card', names: { hero: 'Bold' } }),
    },
  },
});

export const { block: blockSchema, parse: parseLayout } = schema;
export const {
  version: SCHEMA_VERSION,
  themes: themeNames,
  slots: slotNames,
  fields: blockFields,
} = schema;

export type Block = BlockOf<typeof schema>;
export type BlockType = Block['type'];
export type Layout = LayoutOf<typeof schema>;
export type ThemeName = Layout['theme'];
export type SlotName = keyof Layout['slots'];
