import { render, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { z } from 'zod';
import { createCrumbs, defineSchema } from '..';

type Host = { stock: Record<string, number>; broken?: boolean };

const schema = defineSchema({
  version: 1,
  themes: ['light'],
  slots: ['top', 'bottom'],
  blocks: { note: { text: z.string() }, stock: { item: z.string() } },
  containers: { card: {} },
});
const { parse } = schema;

const { CrumbsProvider, ServerSlot, pickLayout } = createCrumbs(schema, {
  gap: 16,
}).components<Host>({
  card: ({ children }) => <View testID="card">{children}</View>,
  note: ({ block }) => <Text>{block.text}</Text>,
  stock: {
    isVisible: (block, host) => block.item in host.stock,
    component: ({ block, host }) => {
      if (host.broken) throw new Error('boom');
      return <Text>{`${block.item}: ${host.stock[block.item]}`}</Text>;
    },
  },
});

const host: Host = { stock: { cups: 3 } };
const note = (id: string, text: string) => ({ id, type: 'note', text });
const stock = (item: string) => ({ id: item, type: 'stock', item });
const doc = (slots: Record<string, unknown[]>) => ({ schemaVersion: 1, theme: 'light', slots });

const layoutOf = (slots: Record<string, unknown[]>) => {
  const result = parse(doc(slots));
  if (!result.ok) throw new Error(result.reason);
  return result.layout;
};
const show = (slots: Record<string, unknown[]>, children: ReactNode, props = {}) => (
  <CrumbsProvider layout={layoutOf(slots)} host={host} {...props}>
    {children}
  </CrumbsProvider>
);
const texts = () => screen.getAllByText(/./).map((node) => node.props.children);

test('server blocks and React code share a screen, in the order the screen is written', async () => {
  await render(
    show(
      { top: [note('a', 'server top')], bottom: [note('b', 'server bottom'), stock('cups')] },
      <>
        <ServerSlot name="top" />
        <Text>my React code</Text>
        <ServerSlot name="bottom" />
      </>,
    ),
  );
  expect(texts()).toEqual(['server top', 'my React code', 'server bottom', 'cups: 3']);
});

test('a slot with nothing visible shows its fallback', async () => {
  await render(
    show(
      { top: [note('a', 'hello')], bottom: [stock('plates')] },
      <ServerSlot name="bottom" fallback={<Text>built-in picks</Text>} />,
    ),
  );
  expect(texts()).toEqual(['built-in picks']);
});

describe('when a block throws', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  test('the rest of the screen survives, and a new layout tries again', async () => {
    const onBlockError = jest.fn();
    const slots = { top: [stock('cups'), note('a', 'still here')] };
    const ui = (
      <>
        <ServerSlot name="top" />
        <Text>my React code</Text>
      </>
    );
    await render(show(slots, ui, { host: { ...host, broken: true }, onBlockError }));
    expect(texts()).toEqual(['still here', 'my React code']);
    expect(onBlockError).toHaveBeenCalledWith({
      blockId: 'cups',
      blockType: 'stock',
      error: expect.objectContaining({ message: 'boom' }),
    });
    await screen.rerender(show(slots, ui));
    expect(texts()).toEqual(['cups: 3', 'still here', 'my React code']);
  });
});

test('a crash while deciding visibility is contained too', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const onBlockError = jest.fn();
  // "in" throws on undefined, the way a host with missing data would.
  const badHost = { stock: undefined as unknown as Host['stock'] };
  const slots = { top: [stock('cups'), note('a', 'still here')] };
  await render(show(slots, <ServerSlot name="top" />, { host: badHost, onBlockError }));
  expect(texts()).toEqual(['still here']);
  expect(onBlockError).toHaveBeenCalledWith({
    blockId: 'cups',
    blockType: 'stock',
    error: expect.any(TypeError),
  });
  jest.restoreAllMocks();
});

test('a block that crashed for lack of data comes back when the data does', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const layout = layoutOf({ top: [stock('cups'), note('a', 'hi')] });
  const ui = (current: Host) => (
    <CrumbsProvider layout={layout} host={current}>
      <ServerSlot name="top" />
    </CrumbsProvider>
  );
  await render(ui({ ...host, broken: true }));
  expect(texts()).toEqual(['hi']);
  await screen.rerender(ui(host));
  expect(texts()).toEqual(['cups: 3', 'hi']);
  jest.restoreAllMocks();
});

test('a slot shows its fallback when everything in it crashed, then tries again', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  const layout = layoutOf({ top: [stock('cups')] });
  const ui = (current: Host) => (
    <CrumbsProvider layout={layout} host={current}>
      <ServerSlot name="top" fallback={<Text>built-in</Text>} />
    </CrumbsProvider>
  );
  await render(ui({ ...host, broken: true }));
  expect(texts()).toEqual(['built-in']);
  await screen.rerender(ui(host));
  expect(texts()).toEqual(['cups: 3']);
  jest.restoreAllMocks();
});

describe('a UI the server put together', () => {
  const card = (id: string, ...children: unknown[]) => ({ id, type: 'card', children });

  test('draws the pieces inside each other', async () => {
    await render(
      show(
        { top: [card('outer', note('a', 'one'), card('inner', stock('cups'))), note('b', 'two')] },
        <ServerSlot name="top" />,
      ),
    );
    expect(texts()).toEqual(['one', 'cups: 3', 'two']);
    const [outer, inner] = screen.getAllByTestId('card');
    expect(within(outer!).getByText('one')).toBeOnTheScreen();
    expect(within(inner!).queryByText('one')).toBeNull();
  });

  test('disappears when nothing inside would show', async () => {
    const slots = { top: [card('c', card('d', stock('plates')))], bottom: [note('n', 'x')] };
    await render(show(slots, <ServerSlot name="top" fallback={<Text>built-in</Text>} />));
    expect(texts()).toEqual(['built-in']);
  });

  test('loses only the piece that crashes', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    const onBlockError = jest.fn();
    const slots = { top: [card('c', stock('cups'), note('a', 'still here'))] };
    await render(
      show(slots, <ServerSlot name="top" />, { host: { ...host, broken: true }, onBlockError }),
    );
    expect(texts()).toEqual(['still here']);
    expect(onBlockError).toHaveBeenCalledWith({
      blockId: 'cups',
      blockType: 'stock',
      error: expect.any(Error),
    });
    jest.restoreAllMocks();
  });
});

describe('showProblems', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());
  const slots = { top: [stock('cups'), { id: 'n', type: 'note' }] };
  const result = parse(doc(slots));
  const props = { skipped: result.skipped, host: { ...host, broken: true } };
  const slot = <ServerSlot name="top" fallback={<Text>built-in</Text>} />;

  test('draws what was skipped and what crashed, where it would have been', async () => {
    await render(show(slots, slot, { ...props, showProblems: true }));
    expect(texts()).toEqual([
      expect.stringMatching(/^note "n" at top\[1\]: text: /),
      'stock "cups" crashed: boom',
    ]);
  });

  test('is off by default, so users never see it', async () => {
    await render(show(slots, slot, props));
    expect(texts()).toEqual(['built-in']);
  });
});

test('a slot outside a provider explains itself', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {});
  await expect(render(<ServerSlot name="top" />)).rejects.toThrow('CrumbsProvider');
  jest.restoreAllMocks();
});

describe('pickLayout', () => {
  const pick = (...candidates: unknown[]) => pickLayout(candidates, host)?.layout.slots.top[0]?.id;
  const good = doc({ top: [note('cached', 'x')] });

  test('takes the first layout that works', () => {
    expect(pick(doc({ top: [note('live', 'x')] }), good)).toBe('live');
  });

  test.each([
    ['is missing', undefined],
    ['is damaged', 'nope'],
    ['is for a newer app', { ...good, schemaVersion: 2 }],
    ['would show nothing', doc({ top: [stock('plates')] })],
  ])('moves on when the first %s', (_name, live) => {
    expect(pick(live, good)).toBe('cached');
  });

  test('returns null when nothing works', () => {
    expect(pickLayout([null, doc({})], host)).toBeNull();
  });

  test('says which one it took, and why it refused the others', () => {
    const refused = jest.fn();
    const newer = { ...good, schemaVersion: 2 };
    const picked = pickLayout([newer, doc({ top: [stock('plates')] }), good], host, refused);
    expect(picked?.index).toBe(2);
    expect(refused.mock.calls).toEqual([
      [{ index: 0, reason: 'newer-version', skipped: [] }],
      [{ index: 1, reason: 'nothing-visible', skipped: [] }],
    ]);
  });
});
