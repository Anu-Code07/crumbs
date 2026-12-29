import { bundledProducts } from '@crumbs/blocks/products';
import { blockFields, type Block, type BlockType } from '@crumbs/blocks/schema';
import type { z } from 'zod';
import { setIn } from './fields';

export type Option = { value: string; label: string };
export type Field = { path: string; label: string } & (
  { kind: 'text' | 'code' | 'date' } | { kind: 'select' | 'checks'; options: Option[] }
);

/** "kaju-katli" and "productId" become "Kaju katli" and "Product id". */
const titleCase = (name: string) => {
  const words = name.replace(/-/g, ' ').replace(/[A-Z]/g, (letter) => ` ${letter.toLowerCase()}`);
  return words.charAt(0).toUpperCase() + words.slice(1);
};
const categories = [...new Set(bundledProducts.map((product) => product.category))];

/** Links are chosen, never typed, so a layout can't point at a screen that doesn't exist. */
const links: Option[] = [
  { value: '/sale/diwali', label: 'Diwali sale' },
  { value: '/sale/christmas', label: 'Christmas sale' },
  ...categories.map((name) => ({ value: `/category/${name}`, label: `All ${name}` })),
  ...bundledProducts.map(({ id, name }) => ({ value: `/product/${id}`, label: name })),
];

const choices: Record<'product' | 'link', Option[]> = {
  link: links,
  product: bundledProducts.map(({ id, name }) => ({ value: id, label: name })),
};

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

type FormField = Field & { path: string; start(now: Date): unknown };

/** Reads one schema field: how to edit it, and what it starts with. An object gives several. */
function readField(path: string, type: z.ZodType): FormField[] {
  const {
    label = titleCase(path.split('.').at(-1) ?? path),
    example,
    ...hints
  } = type.meta() ?? {};
  const field = (
    input: { kind: 'text' | 'code' | 'date' } | { kind: 'select' | 'checks'; options: Option[] },
    first: unknown,
  ): FormField[] => [{ path, label, ...input, start: () => example ?? first }];
  const optionsOf = (values: readonly string[]): Option[] =>
    values.map((value) => ({ value, label: hints.names?.[value] ?? titleCase(value) }));

  switch (type.def.type) {
    case 'object':
      return Object.entries((type as z.ZodObject).shape).flatMap(([key, inner]) =>
        readField(`${path}.${key}`, inner as z.ZodType),
      );
    case 'enum': {
      const options = optionsOf((type as z.ZodEnum).options as string[]);
      return field({ kind: 'select', options }, options[0]?.value);
    }
    case 'array': {
      const element = (type as z.ZodArray).element as z.ZodType;
      const options = hints.choose
        ? choices[hints.choose]
        : element.def.type === 'enum'
          ? optionsOf((element as z.ZodEnum).options as string[])
          : null;
      if (options)
        return field(
          { kind: 'checks', options },
          options.map(({ value }) => value),
        );
      break;
    }
    case 'string': {
      if (hints.choose) {
        const options = choices[hints.choose];
        return field({ kind: 'select', options }, options[0]?.value);
      }
      if ((type as z.ZodString).format === 'datetime') {
        const inAWeek = (now: Date) => new Date(now.getTime() + WEEK_MS).toISOString();
        return [{ path, label, kind: 'date', start: (now) => example ?? inAWeek(now) }];
      }
      return field({ kind: hints.capitals ? 'code' : 'text' }, label);
    }
  }
  throw new Error(
    `The dashboard has no input for "${path}" (${type.def.type}). Add one in readField.`,
  );
}

/** Only for blocks whose type isn't the name an editor would use. */
const names: Partial<Record<BlockType, string>> = { carousel: 'Categories', grid: 'Product grid' };

export const blockTypes = Object.keys(blockFields) as BlockType[];

/** The form for every block, read from the schema. A new block gets one by itself. */
export const catalog = Object.fromEntries(
  blockTypes.map((type) => [
    type,
    {
      name: names[type] ?? titleCase(type),
      fields: Object.entries(blockFields[type]).flatMap(([key, field]) =>
        readField(key, field as z.ZodType),
      ),
    },
  ]),
) as Record<BlockType, { name: string; fields: FormField[] }>;

/** What a group is made of. Offered inside groups, where they make sense. */
export const pieceTypes = [
  'heading',
  'paragraph',
  'picture',
  'button',
  'product',
  'group',
] as const satisfies BlockType[];

/** Offered for the screen itself: everything except loose pieces. */
export const screenTypes = blockTypes.filter(
  (type) => type === 'group' || !(pieceTypes as readonly BlockType[]).includes(type),
);

/** A new block is valid from the start, so it shows up in the preview straight away. */
export function newBlock(type: BlockType, usedIds: string[], now: Date): Block {
  let n = 1;
  while (usedIds.includes(`${type}-${n}`)) n += 1;
  const block = catalog[type].fields.reduce<object>(
    (built, { path, start }) => setIn(built, path, start(now)),
    { id: `${type}-${n}`, type },
  );
  // Starts with something inside, because an empty group shows nothing.
  if (type === 'group') return { ...block, children: [newBlock('heading', usedIds, now)] } as Block;
  return block as Block;
}
