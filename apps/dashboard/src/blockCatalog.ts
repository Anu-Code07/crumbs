import { artNames, bundledProducts } from '@crumbs/blocks/products';
import type { Block, BlockType } from '@crumbs/blocks/schema';

export type Option = { value: string; label: string };
export type Field = { path: string; label: string } & (
  { kind: 'text' | 'code' | 'date' } | { kind: 'select' | 'checks'; options: Option[] }
);

const titleCase = (words: string) =>
  words.charAt(0).toUpperCase() + words.slice(1).replace(/-/g, ' ');
const options = (...values: string[]): Option[] =>
  values.map((value) => ({ value, label: titleCase(value) }));

const categories = [...new Set(bundledProducts.map((product) => product.category))];

/** Links are chosen, never typed, so a layout can't point at a screen that doesn't exist. */
const links: Option[] = [
  { value: '/sale/diwali', label: 'Diwali sale' },
  { value: '/sale/christmas', label: 'Christmas sale' },
  ...categories.map((name) => ({ value: `/category/${name}`, label: `All ${name}` })),
  ...bundledProducts.map(({ id, name }) => ({ value: `/product/${id}`, label: name })),
];

/** One entry per block type: leaving one out fails the type check. */
export const catalog: Record<BlockType, { name: string; fields: Field[] }> = {
  banner: {
    name: 'Banner',
    fields: [
      { path: 'headline', label: 'Headline', kind: 'text' },
      {
        path: 'art',
        label: 'Picture',
        kind: 'select',
        options: options('doughnut', 'laddoos', 'gingerbread'),
      },
      { path: 'cta.label', label: 'Button', kind: 'text' },
      { path: 'cta.href', label: 'Button opens', kind: 'select', options: links },
    ],
  },
  carousel: {
    name: 'Categories',
    fields: [
      {
        path: 'categories',
        label: 'Show',
        kind: 'checks',
        options: options('cakes', 'boxes', 'cookies'),
      },
    ],
  },
  grid: {
    name: 'Product grid',
    fields: [
      {
        path: 'productIds',
        label: 'Products',
        kind: 'checks',
        options: bundledProducts.map(({ id, name }) => ({ value: id, label: name })),
      },
    ],
  },
  coupon: {
    name: 'Coupon',
    fields: [
      { path: 'title', label: 'Title', kind: 'text' },
      { path: 'detail', label: 'Detail', kind: 'text' },
      { path: 'code', label: 'Code', kind: 'code' },
    ],
  },
  countdown: {
    name: 'Countdown',
    fields: [
      { path: 'label', label: 'Label', kind: 'text' },
      { path: 'endsAt', label: 'Ends at (your local time)', kind: 'date' },
    ],
  },
  text: { name: 'Text', fields: [{ path: 'body', label: 'Text', kind: 'text' }] },
  group: {
    name: 'Group',
    fields: [
      {
        path: 'direction',
        label: 'Arrange',
        kind: 'select',
        options: [
          { value: 'column', label: 'Top to bottom' },
          { value: 'row', label: 'Side by side' },
        ],
      },
      {
        path: 'background',
        label: 'Background',
        kind: 'select',
        options: [
          { value: 'none', label: 'None' },
          { value: 'card', label: 'Card' },
          { value: 'accent', label: 'Accent' },
          { value: 'hero', label: 'Bold' },
        ],
      },
    ],
  },
  heading: { name: 'Heading', fields: [{ path: 'text', label: 'Heading', kind: 'text' }] },
  paragraph: { name: 'Paragraph', fields: [{ path: 'text', label: 'Paragraph', kind: 'text' }] },
  picture: {
    name: 'Picture',
    fields: [
      { path: 'art', label: 'Picture', kind: 'select', options: options(...artNames) },
      {
        path: 'size',
        label: 'Size',
        kind: 'select',
        options: [
          { value: 's', label: 'Small' },
          { value: 'm', label: 'Medium' },
          { value: 'l', label: 'Large' },
        ],
      },
    ],
  },
  button: {
    name: 'Button',
    fields: [
      { path: 'label', label: 'Label', kind: 'text' },
      { path: 'href', label: 'Opens', kind: 'select', options: links },
    ],
  },
  product: {
    name: 'Product',
    fields: [
      {
        path: 'productId',
        label: 'Product',
        kind: 'select',
        options: bundledProducts.map(({ id, name }) => ({ value: id, label: name })),
      },
    ],
  },
};

/** What a group is made of. Offered inside groups, where they make sense. */
export const pieceTypes = [
  'heading',
  'paragraph',
  'picture',
  'button',
  'product',
  'group',
] as const satisfies BlockType[];

export const blockTypes = Object.keys(catalog) as BlockType[];
/** Offered for the screen itself: everything except loose pieces. */
export const screenTypes = blockTypes.filter(
  (type) => type === 'group' || !(pieceTypes as readonly BlockType[]).includes(type),
);

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** A new block is valid from the start, so it shows up in the preview straight away. */
export function newBlock(type: BlockType, usedIds: string[], now: Date): Block {
  let n = 1;
  while (usedIds.includes(`${type}-${n}`)) n += 1;
  const id = `${type}-${n}`;
  switch (type) {
    case 'banner':
      return {
        id,
        type,
        headline: 'Fresh from the oven',
        art: 'doughnut',
        cta: { label: 'Shop now', href: '/category/doughnuts' },
      };
    case 'carousel':
      return { id, type, categories: ['cakes', 'boxes', 'cookies'] };
    case 'grid':
      return { id, type, productIds: ['strawberry-ring', 'pista-eclair'] };
    case 'coupon':
      return { id, type, title: '₹100 off', detail: 'On orders over ₹500', code: 'CRUMBS' };
    case 'countdown':
      return {
        id,
        type,
        label: 'Sale ends in',
        endsAt: new Date(now.getTime() + WEEK_MS).toISOString(),
      };
    case 'text':
      return { id, type, body: 'Baked this morning, at your door by evening.' };
    case 'group':
      // Starts with something inside, because an empty group shows nothing.
      return {
        id,
        type,
        direction: 'column',
        background: 'card',
        children: [newBlock('heading', usedIds, now)],
      };
    case 'heading':
      return { id, type, text: 'Your new idea' };
    case 'paragraph':
      return { id, type, text: 'Say a little more about it here.' };
    case 'picture':
      return { id, type, art: 'doughnut', size: 'm' };
    case 'button':
      return { id, type, label: 'Take a look', href: '/category/doughnuts' };
    case 'product':
      return { id, type, productId: 'strawberry-ring' };
  }
}
