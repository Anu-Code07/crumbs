import type { Block, Layout } from '@crumbs/blocks/schema';
import { describe, expect, test } from 'vitest';
import { blockTypes, newBlock } from './blockCatalog';
import { everyBlock, reduce, start, type Action, type History } from './draft';
import { parseLayout } from '@crumbs/blocks/schema';

const text = (id: string, body = id): Block => ({ id, type: 'text', body });
const layout = (top: string[], bottom: string[]): Layout => ({
  theme: 'everyday',
  slots: { top: top.map((id) => text(id)), bottom: bottom.map((id) => text(id)) },
});
const run = (from: Layout, ...actions: Action[]): History => actions.reduce(reduce, start(from));
const ids = ({ present }: History) =>
  [present.slots.top, present.slots.bottom].map((blocks) => blocks.map((b) => b.id).join(''));

const nudge = (id: string, by: -1 | 1): Action => ({ type: 'nudge', id, by });

test.each([
  ['down inside a slot', nudge('a', 1), ['ba', 'cd']],
  ['up inside a slot', nudge('d', -1), ['ab', 'dc']],
  ['down into the next slot', nudge('b', 1), ['a', 'bcd']],
  ['up into the slot before', nudge('c', -1), ['abc', 'd']],
  ['not above the first block', nudge('a', -1), ['ab', 'cd']],
  ['not below the last block', nudge('d', 1), ['ab', 'cd']],
])('arrows move a block %s', (_name, action, expected) => {
  expect(ids(run(layout(['a', 'b'], ['c', 'd']), action))).toEqual(expected);
});

test('arrows can move a block into an empty slot', () => {
  expect(ids(run(layout(['a'], []), nudge('a', 1)))).toEqual(['', 'a']);
});

test.each([
  ['before a later block in its slot', { slot: 'top', before: 'c' }, ['bac', 'd']],
  ['into another slot', { slot: 'bottom', before: 'd' }, ['bc', 'ad']],
  ['to the end of a slot', { slot: 'bottom', before: null }, ['bc', 'da']],
  ['onto itself', { slot: 'top', before: 'a' }, ['abc', 'd']],
] as const)('dropping a block %s', (_name, to, expected) => {
  expect(ids(run(layout(['a', 'b', 'c'], ['d']), { type: 'drop', id: 'a', ...to }))).toEqual(
    expected,
  );
});

test('the last block cannot be removed, because the app would refuse an empty layout', () => {
  expect(
    ids(run(layout(['a'], ['b']), { type: 'remove', id: 'a' }, { type: 'remove', id: 'b' })),
  ).toEqual(['', 'b']);
});

test('undo steps back one change at a time, and stops at the start', () => {
  const history = run(
    layout(['a', 'b'], []),
    { type: 'remove', id: 'a' },
    { type: 'theme', theme: 'diwali' },
  );
  const once = reduce(history, { type: 'undo' });
  expect([ids(once), once.present.theme]).toEqual([['b', ''], 'everyday']);
  const back = [1, 2, 3].reduce((h) => reduce(h, { type: 'undo' }), once);
  expect(ids(back)).toEqual(['ab', '']);
});

test('typing in one block is a single undo step', () => {
  const edit = (id: string, body: string): Action => ({ type: 'edit', block: text(id, body) });
  const history = run(layout(['a', 'b'], []), edit('a', 'x'), edit('a', 'xy'), edit('b', 'z'));
  const first = reduce(history, { type: 'undo' });
  expect(first.present.slots.top).toEqual([text('a', 'xy'), text('b')]);
  expect(reduce(first, { type: 'undo' }).present.slots.top).toEqual([text('a'), text('b')]);
});

test('a change that does nothing adds no undo step', () => {
  const history = run(layout(['a'], []), nudge('a', -1), { type: 'theme', theme: 'everyday' });
  expect(history.past).toEqual([]);
});

describe('inside groups', () => {
  const group = (id: string, ...children: Block[]): Block => ({
    id,
    type: 'group',
    direction: 'column',
    background: 'card',
    children,
  });
  const from: Layout = {
    theme: 'everyday',
    slots: { top: [group('g', text('a'), group('h', text('b'), text('c')))], bottom: [] },
  };
  const shape = (blocks: Block[]): string =>
    blocks.map((b) => (b.type === 'group' ? `${b.id}(${shape(b.children)})` : b.id)).join('');
  const after = (...actions: Action[]) => shape(run(from, ...actions).present.slots.top);

  test('edits reach any depth', () => {
    const history = run(from, { type: 'edit', block: text('c', 'new') });
    expect(JSON.stringify(history.present.slots.top)).toContain('"new"');
  });

  test('adding puts a piece in the group asked for', () => {
    expect(after({ type: 'add', block: text('d'), parent: 'h' })).toBe('g(ah(bcd))');
  });

  test('removing works at any depth, even when only one block is left outside', () => {
    expect(after({ type: 'remove', id: 'b' })).toBe('g(ah(c))');
    expect(after({ type: 'remove', id: 'g' })).toBe('g(ah(bc))');
  });

  test('arrows move a piece within its own group and stop at the ends', () => {
    expect(after(nudge('c', -1))).toBe('g(ah(cb))');
    expect(after(nudge('h', -1))).toBe('g(h(bc)a)');
    expect(after(nudge('c', 1))).toBe('g(ah(bc))');
    expect(run(from, nudge('c', 1)).past).toEqual([]);
  });
});

test.each(blockTypes)(
  'a new %s is valid straight away and gets an id nothing else uses',
  (type) => {
    const now = new Date('2026-12-29T10:00:00Z');
    const once = run(layout([], ['a']), { type: 'add', block: newBlock(type, [], now) });
    const usedIds = everyBlock(once.present).map((block) => block.id);
    const { slots } = reduce(once, { type: 'add', block: newBlock(type, usedIds, now) }).present;
    const result = parseLayout({ schemaVersion: 1, theme: 'everyday', slots });
    if (!result.ok) throw new Error(result.reason);
    expect(result.skipped).toEqual([]);
    expect(result.layout.slots.bottom).toHaveLength(3);
  },
);
