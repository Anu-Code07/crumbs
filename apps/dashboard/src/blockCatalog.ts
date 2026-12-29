import { bundledProducts } from '@crumbs/blocks/products';
import type { Block } from '@crumbs/blocks/schema';

export type Option = { value: string; label: string };
export type Field = { path: string; label: string } & (
  { kind: 'text' | 'code' | 'date' } | { kind: 'select' | 'checks'; options: Option[] }
);

const titleCase = (words: string) => words.charAt(0).toUpperCase() + words.slice(1);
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
export const catalog: Record<Block['type'], { name: string; fields: Field[] }> = {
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
};

export const blockTypes = Object.keys(catalog) as Block['type'][];

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** A new block is valid from the start, so it shows up in the preview straight away. */
export function newBlock(type: Block['type'], usedIds: string[], now: Date): Block {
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
  }
}
