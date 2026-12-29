import { z } from 'zod';
import { createParser } from '../parser';

const block = z.discriminatedUnion('type', [
  z.object({ id: z.string(), type: z.literal('note'), text: z.string() }),
  z.object({ id: z.string(), type: z.literal('picture'), url: z.string() }),
]);

const parse = createParser({
  version: 2,
  themes: ['light', 'dark'],
  slots: ['top', 'bottom'],
  blockSchema: block,
  blockTypes: ['note', 'picture'],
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
    { slot: 'top', index: 0, id: 'v', reason: 'unknown-type' },
    { slot: 'top', index: 2, id: 'n', reason: 'invalid' },
    { slot: 'top', index: 3, reason: 'invalid' },
    { slot: 'bottom', index: 0, id: 'a', reason: 'duplicate-id' },
  ]);
});

test('skips a slot this app does not have', () => {
  const result = parse(doc({ top: [note('a')], sidebar: [note('b')] }));
  expect(result?.skipped).toEqual([{ slot: 'sidebar', reason: 'unknown-slot' }]);
});

test('a damaged slot does not take the others down', () => {
  const result = parse(doc({ top: 'oops', bottom: [note('a')] }));
  expect(result?.layout.slots).toEqual({ top: [], bottom: [note('a')] });
  expect(result?.skipped).toEqual([{ slot: 'top', reason: 'invalid' }]);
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
