import { Text } from 'react-native';
import { z } from 'zod';
import { createCrumbs, defineSchema, type BlockOf, type LayoutOf } from '..';

// The type check is the real test here: each "expect error" line fails it if the mistake is allowed.
const schema = defineSchema({
  version: 1,
  themes: ['light', 'dark'],
  slots: ['top'],
  blocks: { note: { text: z.string() }, price: { paise: z.number() } },
});

test('types come from the schema', () => {
  const note: BlockOf<typeof schema, 'note'> = { id: 'a', type: 'note', text: 'Hi' };
  const layout: LayoutOf<typeof schema> = { theme: 'dark', slots: { top: [note] } };
  // @ts-expect-error a price block has no text
  const wrong: BlockOf<typeof schema, 'price'> = { id: 'a', type: 'price', text: 'Hi' };
  // @ts-expect-error there is no such theme
  const neon: LayoutOf<typeof schema>['theme'] = 'neon';
  expect([layout.slots.top[0], wrong.type, neon]).toEqual([note, 'price', 'neon']);
});

test('only containers get children', () => {
  const nested = defineSchema({
    version: 1,
    themes: ['light'],
    slots: ['top'],
    blocks: { note: { text: z.string() } },
    containers: { row: { gap: z.number() } },
  });
  const row: BlockOf<typeof nested, 'row'> = {
    id: 'r',
    type: 'row',
    gap: 4,
    children: [{ id: 'a', type: 'note', text: 'Hi' }],
  };
  createCrumbs(nested).components({
    row: ({ block, children }) => <Text style={{ margin: block.gap }}>{children}</Text>,
    // @ts-expect-error a note holds nothing
    note: ({ children }) => <Text>{children}</Text>,
  });
  expect(row.children).toHaveLength(1);
});

test('mistakes are caught where they are made', () => {
  const Price = () => <Text>price</Text>;
  const { ServerSlot } = createCrumbs(schema).components<{ open(): void }>({
    note: ({ block, host }) => {
      host.open();
      // @ts-expect-error a note has no price
      return <Text>{block.paise}</Text>;
    },
    price: Price,
  });
  // @ts-expect-error the price block has no component
  createCrumbs(schema).components({ note: Price });
  // @ts-expect-error there is no such slot
  expect(<ServerSlot name="tpo" />).toBeTruthy();
});

test('an app whose blocks need nothing does not pass a host', () => {
  const { CrumbsProvider, pickLayout } = createCrumbs(schema).components({
    note: () => null,
    price: () => null,
  });
  const picked = pickLayout([
    { schemaVersion: 1, theme: 'light', slots: { top: [{ id: 'a', type: 'note', text: 'Hi' }] } },
  ]);
  expect(picked && <CrumbsProvider layout={picked.layout}>{null}</CrumbsProvider>).toBeTruthy();
  expect(() =>
    // @ts-expect-error "id" is added by the SDK
    defineSchema({ version: 1, themes: ['a'], slots: ['b'], blocks: { x: { id: z.number() } } }),
  ).toThrow('id');
});
