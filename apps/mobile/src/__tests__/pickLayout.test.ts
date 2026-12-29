import { productsById } from '../data/bundled';
import { pickLayout } from '../data/pickLayout';

const layoutOf = (...blocks: unknown[]) => ({ schemaVersion: 1, theme: 'diwali', blocks });
const text = (id: string) => ({ id, type: 'text', body: 'Hello' });
const pick = (...candidates: unknown[]) => pickLayout(candidates, productsById)?.layout.blocks[0]?.id;

test('takes the first layout that works', () => {
  expect(pick(layoutOf(text('live')), layoutOf(text('cached')))).toBe('live');
});

test.each([
  ['is missing', undefined],
  ['is damaged', 'nope'],
  ['is for a newer app', { ...layoutOf(text('live')), schemaVersion: 2 }],
  ['has only products that are gone', layoutOf({ id: 'g', type: 'grid', productIds: ['gone'] })],
])('moves on when the first %s', (_name, live) => {
  expect(pick(live, layoutOf(text('cached')))).toBe('cached');
});

test('returns null when nothing works', () => {
  expect(pickLayout([null, layoutOf()], productsById)).toBeNull();
});
