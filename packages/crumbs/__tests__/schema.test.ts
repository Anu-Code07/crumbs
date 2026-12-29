import { z } from 'zod';
import { defineSchema, MAX_DEPTH } from '../schema';

const { parse, block } = defineSchema({
  version: 2,
  themes: ['light', 'dark'],
  slots: ['top', 'bottom'],
  blocks: { note: { text: z.string() }, picture: { url: z.string() } },
});

const good = (input: unknown) => {
  const result = parse(input);
  if (!result.ok) throw new Error(result.reason);
  return result;
};
const note = (id: string) => ({ id, type: 'note', text: 'Hi' });
const doc = (slots: unknown, extra = {}) => ({ schemaVersion: 2, theme: 'dark', slots, ...extra });

test('gives every slot its blocks, and an empty list to a missing slot', () => {
  expect(parse(doc({ top: [note('a'), note('b')] }))).toEqual({
    ok: true,
    layout: { theme: 'dark', slots: { top: [note('a'), note('b')], bottom: [] } },
    skipped: [],
  });
});

test('reports each skipped block with its slot, position and reason', () => {
  const result = good(
    doc({
      top: [{ id: 'v', type: 'video' }, note('a'), { id: 'n', type: 'note' }, null],
      bottom: [note('a'), note('b')],
    }),
  );
  expect(result.layout.slots).toEqual({ top: [note('a')], bottom: [note('b')] });
  expect(result.skipped).toMatchObject([
    { slot: 'top', path: [0], id: 'v', reason: 'unknown-type' },
    { slot: 'top', path: [2], id: 'n', reason: 'invalid' },
    { slot: 'top', path: [3], reason: 'invalid' },
    { slot: 'bottom', path: [0], id: 'a', reason: 'duplicate-id' },
  ]);
});

test('skips a slot this app does not have', () => {
  const result = good(doc({ top: [note('a')], sidebar: [note('b')] }));
  expect(result.skipped).toMatchObject([{ slot: 'sidebar', path: [], reason: 'unknown-slot' }]);
});

test('a damaged slot does not take the others down', () => {
  const result = good(doc({ top: 'oops', bottom: [note('a')] }));
  expect(result.layout.slots).toEqual({ top: [], bottom: [note('a')] });
  expect(result.skipped).toMatchObject([{ slot: 'top', path: [], reason: 'invalid' }]);
});

test('uses the first theme when it does not know the one asked for', () => {
  expect(good(doc({ top: [note('a')] }, { theme: 'neon' })).layout.theme).toBe('light');
});

test.each([
  ['null', null, 'not-a-layout'],
  ['a string', 'nope', 'not-a-layout'],
  ['no slots', { schemaVersion: 2, theme: 'dark' }, 'not-a-layout'],
  ['empty slots', doc({ top: [], bottom: [] }), 'empty'],
  ['a newer format', { schemaVersion: 3, anything: 'else' }, 'newer-version'],
])('refuses %s and says why', (_name, input, reason) => {
  expect(parse(input)).toEqual({ ok: false, reason, skipped: [] });
});

describe('damage', () => {
  const broken = (id: string) => ({ id, type: 'note' });
  const unknown = (id: string) => ({ id, type: 'video' });

  test('more broken blocks than good ones means the layout is not usable', () => {
    expect(parse(doc({ top: [note('a'), broken('b')] })).ok).toBe(true);
    expect(parse(doc({ top: [note('a'), broken('b'), broken('c')] }))).toMatchObject({
      ok: false,
      reason: 'too-damaged',
      skipped: [{ id: 'b' }, { id: 'c' }],
    });
  });

  test('blocks from a newer app are not damage', () => {
    expect(parse(doc({ top: [note('a'), unknown('b'), unknown('c')] })).ok).toBe(true);
  });
});

test('names from JavaScript itself are not mistaken for blocks or slots', () => {
  const odd = JSON.parse(
    '{"schemaVersion":2,"theme":"constructor","slots":{"__proto__":[],"constructor":[],"top":[{"id":"__proto__","type":"note","text":"Hi"},{"id":"x","type":"toString"}]}}',
  );
  const result = good(odd);
  expect(result.layout.theme).toBe('light');
  expect(result.layout.slots.top.map((b) => b.id)).toEqual(['__proto__']);
  expect(result.skipped).toMatchObject([
    { slot: 'top', path: [1], id: 'x', reason: 'unknown-type' },
    { slot: 'constructor', reason: 'unknown-slot' },
  ]);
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
  const good = (...blocks: unknown[]) => {
    const result = top(...blocks);
    if (!result.ok) throw new Error(result.reason);
    return result;
  };

  test('hold blocks and other containers', () => {
    const tree = row('outer', note('a'), row('inner', note('b')));
    expect(top(tree)).toEqual({
      ok: true,
      layout: { theme: 'dark', slots: { top: [tree] } },
      skipped: [],
    });
  });

  test('lose only the children that are wrong, and say where they were', () => {
    const result = good(note('a'), row('r', note('b'), { id: 'v', type: 'video' }, note('a')));
    expect(result.layout.slots.top).toEqual([note('a'), row('r', note('b'))]);
    expect(result.skipped).toMatchObject([
      { slot: 'top', path: [1, 1], id: 'v', reason: 'unknown-type' },
      { slot: 'top', path: [1, 2], id: 'a', reason: 'duplicate-id' },
    ]);
  });

  test('need a list of children', () => {
    const result = good(note('a'), { id: 'r', type: 'row', gap: 's' });
    expect(result.skipped).toMatchObject([{ slot: 'top', path: [1], id: 'r', reason: 'invalid' }]);
  });

  test('nested without end are cut off instead of crashing the app', () => {
    let deep: unknown = note('leaf');
    for (let i = 0; i < 50_000; i += 1) deep = row(`r${i}`, deep);
    const result = good(note('a'), deep);
    expect(result.layout.slots.top[0]).toEqual(note('a'));
    expect(result.skipped).toMatchObject([{ reason: 'too-deep' }]);
  });

  test('have the same depth limit in an editor as on the phone', () => {
    const nest = (levels: number) => {
      let tree: unknown = note('leaf');
      for (let i = 1; i < levels; i += 1) tree = row(`r${i}`, tree);
      return tree;
    };
    expect(block.safeParse(nest(MAX_DEPTH)).success).toBe(true);
    expect(good(nest(MAX_DEPTH)).skipped).toEqual([]);
    expect(block.safeParse(nest(MAX_DEPTH + 1)).success).toBe(false);
    expect(good(nest(MAX_DEPTH + 1)).skipped).toHaveLength(1);
    expect(block.safeParse(nest(50_000)).success).toBe(false);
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

test('a field check that throws costs one block, not the layout', () => {
  const { parse } = defineSchema({
    version: 2,
    themes: ['dark'],
    slots: ['top'],
    blocks: { link: { href: z.string().refine((v) => new URL(v).protocol === 'https:') } },
  });
  const link = (id: string, href: string) => ({ id, type: 'link', href });
  expect(parse(doc({ top: [link('a', 'nope'), link('b', 'https://ok.example')] }))).toMatchObject({
    ok: true,
    layout: { slots: { top: [{ id: 'b' }] } },
    skipped: [{ slot: 'top', path: [0], id: 'a', reason: 'invalid' }],
  });
});

test.each(['id', 'type', 'children'])('the field name "%s" is reserved', (name) => {
  const blocks = { note: { [name]: z.string() } } as Record<string, {}>;
  expect(() => defineSchema({ version: 1, themes: ['a'], slots: ['b'], blocks })).toThrow(name);
});

test('every skipped block says which one it is, where, and what is wrong', () => {
  const { parse } = defineSchema({
    version: 2,
    themes: ['dark'],
    slots: ['top', 'bottom'],
    blocks: { coupon: { code: z.string().regex(/^[A-Z]+$/, 'use capital letters') } },
    containers: { row: {} },
  });
  const coupon = (id: string, code: unknown) => ({ id, type: 'coupon', code });
  const children = [coupon('a', 'OK'), coupon('offer', 'no'), coupon('a', 'OK')];
  const row = { id: 'r', type: 'row', children };
  const top = [row, coupon('b', 'OK'), { id: 'v', type: 'video' }, null];
  expect(parse(doc({ top, bottom: 'oops', side: [] })).skipped.map((s) => s.message)).toEqual([
    'coupon "offer" at top[0][1]: code: use capital letters',
    'coupon "a" at top[0][2]: another block already has this id',
    'video "v" at top[2]: this app\'s schema has no block called "video"',
    expect.stringMatching(/^Block at top\[3\]: ./),
    'Slot "bottom" must be a list of blocks',
    'This app\'s schema has no slot called "side"',
  ]);
});

test('an editor can read the fields of each block', () => {
  const { fields } = defineSchema({
    version: 1,
    themes: ['dark'],
    slots: ['top'],
    blocks: { note: { text: z.string().meta({ label: 'Words' }) } },
    containers: { row: { gap: z.enum(['s', 'm']) } },
  });
  expect(Object.keys(fields)).toEqual(['note', 'row']);
  expect(Object.keys(fields.row)).toEqual(['gap']);
});
