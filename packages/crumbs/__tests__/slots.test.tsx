import { render, screen } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { z } from 'zod';
import { createParser, createCrumbs } from '..';

const blockSchema = z.discriminatedUnion('type', [
  z.object({ id: z.string(), type: z.literal('note'), text: z.string() }),
  z.object({ id: z.string(), type: z.literal('stock'), item: z.string() }),
]);
type Block = z.infer<typeof blockSchema>;
type Host = { stock: Record<string, number>; broken?: boolean };

const parse = createParser({
  version: 1,
  themes: ['light'],
  slots: ['top', 'bottom'],
  blockSchema,
  blockTypes: ['note', 'stock'],
});

const { CrumbsProvider, ServerSlot, pickLayout } = createCrumbs<Block, 'light', 'top' | 'bottom', Host>(
  {
    parse,
    gap: 16,
    blocks: {
      note: { Component: ({ block }) => <Text>{block.text}</Text> },
      stock: {
        isVisible: (block, host) => block.item in host.stock,
        Component: ({ block, host }) => {
          if (host.broken) throw new Error('boom');
          return <Text>{`${block.item}: ${host.stock[block.item]}`}</Text>;
        },
      },
    },
  },
);

const host: Host = { stock: { cups: 3 } };
const note = (id: string, text: string) => ({ id, type: 'note', text });
const stock = (item: string) => ({ id: item, type: 'stock', item });
const doc = (slots: Record<string, unknown[]>) => ({ schemaVersion: 1, theme: 'light', slots });

const show = (slots: Record<string, unknown[]>, children: ReactNode, props = {}) => (
  <CrumbsProvider layout={parse(doc(slots))!.layout} host={host} {...props}>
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
    expect(onBlockError).toHaveBeenCalledWith('cups', expect.objectContaining({ message: 'boom' }));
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
  expect(onBlockError).toHaveBeenCalledWith('cups', expect.any(TypeError));
  jest.restoreAllMocks();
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
});
