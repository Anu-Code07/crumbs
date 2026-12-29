import { z } from 'zod';
import { defineSchema } from '../schema';

const { parse, block } = defineSchema({
  version: 2,
  themes: ['light', 'dark'],
  slots: ['top', 'bottom'],
  blocks: { note: { text: z.string() }, picture: { url: z.string() } },
});

const note = (id: string) => ({ id, type: 'note', text: 'Hi' });
const doc = (slots: unknown, extra = {}) => ({ schemaVersion: 2, theme: 'dark', slots, ...extra });

test('gives every slot its blocks, and an empty list to a missing slot', () => {
  expect(parse(doc({ top: [note('a'), note('b')] }))).toEqual({
    layout: { theme: 'dark', slots: { top: [note('a'), note('b')], bottom: [] } },
    skipped: [],
  });
});

test('reports each skipped block with its slot, position and reason', () => {
  const result = parse(
    doc({
      top: [{ id: 'v', type: 'video' }, note('a'), { id: 'n', type: 'note' }, null],
      bottom: [note('a'), note('b')],
    }),
  );
  expect(result?.layout.slots).toEqual({ top: [note('a')], bottom: [note('b')] });
  expect(result?.skipped).toEqual([
    { slot: 'top', path: [0], id: 'v', reason: 'unknown-type' },
    { slot: 'top', path: [2], id: 'n', reason: 'invalid' },
    { slot: 'top', path: [3], reason: 'invalid' },
    { slot: 'bottom', path: [0], id: 'a', reason: 'duplicate-id' },
  ]);
});

test('skips a slot this app does not have', () => {
  const result = parse(doc({ top: [note('a')], sidebar: [note('b')] }));
  expect(result?.skipped).toEqual([{ slot: 'sidebar', path: [], reason: 'unknown-slot' }]);
});

test('a damaged slot does not take the others down', () => {
  const result = parse(doc({ top: 'oops', bottom: [note('a')] }));
  expect(result?.layout.slots).toEqual({ top: [], bottom: [note('a')] });
  expect(result?.skipped).toEqual([{ slot: 'top', path: [], reason: 'invalid' }]);
});

test('uses the first theme when it does not know the one asked for', () => {
  expect(parse(doc({ top: [note('a')] }, { theme: 'neon' }))?.layout.theme).toBe('light');
});

test.each([
  ['null', null],
  ['a string', 'nope'],
  ['no slots', { schemaVersion: 2, theme: 'dark' }],
  ['empty slots', doc({ top: [], bottom: [] })],
  ['a newer format', doc({ top: [note('a')] }, { schemaVersion: 3 })],
])('returns null for %s', (_name, input) => {
  expect(parse(input)).toBeNull();
});

describe('damage', () => {
  const broken = (id: string) => ({ id, type: 'note' });
  const unknown = (id: string) => ({ id, type: 'video' });

  test('more broken blocks than good ones means the layout is not usable', () => {
    expect(parse(doc({ top: [note('a'), broken('b')] }))).not.toBeNull();
    expect(parse(doc({ top: [note('a'), broken('b'), broken('c')] }))).toBeNull();
  });

  test('blocks from a newer app are not damage', () => {
    expect(parse(doc({ top: [note('a'), unknown('b'), unknown('c')] }))).not.toBeNull();
  });
});

test('names from JavaScript itself are not mistaken for blocks or slots', () => {
  const odd = JSON.parse(
    '{"schemaVersion":2,"theme":"constructor","slots":{"__proto__":[],"constructor":[],"top":[{"id":"__proto__","type":"note","text":"Hi"},{"id":"x","type":"toString"}]}}',
  );
  const result = parse(odd);
  expect(result?.layout.theme).toBe('light');
  expect(result?.layout.slots.top.map((b) => b.id)).toEqual(['__proto__']);
  expect(result?.skipped).toContainEqual({
    slot: 'top',
    path: [1],
    id: 'x',
    reason: 'unknown-type',
  });
});

test('one block can be checked alone, for an editor', () => {
  expect(block.safeParse(note('a')).success).toBe(true);
  expect(block.safeParse({ id: '', type: 'note', text: 'Hi' }).success).toBe(false);
});

describe('containers', () => {
  const { parse, block } = defineSchema({
    version: 2,
    themes: ['dark'],
    slots: ['top'],
    blocks: { note: { text: z.string() } },
    containers: { row: { gap: z.enum(['s', 'm']) } },
  });
  const row = (id: string, ...children: unknown[]) => ({ id, type: 'row', gap: 's', children });
  const top = (...blocks: unknown[]) => parse(doc({ top: blocks }));

  test('hold blocks and other containers', () => {
    const tree = row('outer', note('a'), row('inner', note('b')));
    expect(top(tree)).toEqual({
      layout: { theme: 'dark', slots: { top: [tree] } },
      skipped: [],
    });
  });

  test('lose only the children that are wrong, and say where they were', () => {
    const result = top(note('a'), row('r', note('b'), { id: 'v', type: 'video' }, note('a')));
    expect(result?.layout.slots.top).toEqual([note('a'), row('r', note('b'))]);
    expect(result?.skipped).toEqual([
      { slot: 'top', path: [1, 1], id: 'v', reason: 'unknown-type' },
      { slot: 'top', path: [1, 2], id: 'a', reason: 'duplicate-id' },
    ]);
  });

  test('need a list of children', () => {
    const result = top(note('a'), { id: 'r', type: 'row', gap: 's' });
    expect(result?.skipped).toEqual([{ slot: 'top', path: [1], id: 'r', reason: 'invalid' }]);
  });

  test('nested without end are cut off instead of crashing the app', () => {
    let deep: unknown = note('leaf');
    for (let i = 0; i < 50_000; i += 1) deep = row(`r${i}`, deep);
    const result = top(note('a'), deep);
    expect(result?.layout.slots.top[0]).toEqual(note('a'));
    expect(result?.skipped).toEqual([expect.objectContaining({ reason: 'too-deep' })]);
  });

  test('are checked all the way down when an editor checks one block', () => {
    expect(block.safeParse(row('r', row('s', note('a')))).success).toBe(true);
    expect(block.safeParse(row('r', row('s', { id: 'x', type: 'note' }))).success).toBe(false);
  });

  test('cannot share a name with a block', () => {
    expect(() =>
      defineSchema({
        version: 1,
        themes: ['a'],
        slots: ['b'],
        blocks: { row: {} },
        containers: { row: {} },
      }),
    ).toThrow('row');
  });
});
