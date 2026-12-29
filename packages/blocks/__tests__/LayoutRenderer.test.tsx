import { render, screen } from '@testing-library/react-native';
import christmas from '../examples/christmas.json';
import diwali from '../examples/diwali.json';
import everyday from '../examples/everyday.json';
import type { BlockHost } from '../host';
import { hasVisibleBlock, LayoutRenderer } from '../LayoutRenderer';
import { bundledProducts } from '../products';
import { parseLayout, type Layout } from '../schema';

const products = Object.fromEntries(bundledProducts.map((p) => [p.id, p]));
const host: BlockHost = { products, onNavigate: jest.fn(), onCopyCode: jest.fn(async () => true) };

const shownIds = () => screen.queryAllByTestId(/^block-/).map((view) => view.props.testID);
const text = (id: string, body: string) => ({ id, type: 'text' as const, body });
const layoutOf = (...blocks: Layout['blocks']): Layout => ({ theme: 'everyday', blocks });
const grid = { id: 'picks', type: 'grid' as const, productIds: ['besan-laddoo'] };

/** Fails while a block renders, the way a real bug in a block would. */
const brokenHost: BlockHost = {
  ...host,
  products: Object.defineProperty({}, 'besan-laddoo', {
    get() {
      throw new Error('boom');
    },
  }),
};

test.each([
  ['everyday', everyday],
  ['diwali', diwali],
  ['christmas', christmas],
])('renders every block of the %s layout in order', async (_name, json) => {
  const { layout } = parseLayout(json)!;
  await render(<LayoutRenderer layout={layout} host={host} />);
  expect(shownIds()).toEqual(json.blocks.map((b) => `block-${b.id}`));
});

test('leaves no gap for a grid whose products are all gone', async () => {
  const layout = layoutOf(text('a', 'Above'), { ...grid, productIds: ['gone'] }, text('b', 'Below'));
  await render(<LayoutRenderer layout={layout} host={host} />);
  expect(shownIds()).toEqual(['block-a', 'block-b']);
});

test('knows when a layout would show nothing', () => {
  const goneGrid = { ...grid, productIds: ['gone'] };
  expect(hasVisibleBlock(layoutOf(goneGrid), products)).toBe(false);
  expect(hasVisibleBlock(layoutOf(goneGrid, text('a', 'Hi')), products)).toBe(true);
  expect(hasVisibleBlock(layoutOf(grid), products)).toBe(true);
});

describe('when a block throws', () => {
  // React reports every caught render error to the console.
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => {}));
  afterEach(() => jest.restoreAllMocks());

  test('its neighbours still render and the host is told which one failed', async () => {
    const onBlockError = jest.fn();
    const layout = layoutOf(text('a', 'Above'), grid, text('b', 'Below'));
    await render(<LayoutRenderer layout={layout} host={brokenHost} onBlockError={onBlockError} />);
    expect(screen.getByText('Above')).toBeOnTheScreen();
    expect(screen.getByText('Below')).toBeOnTheScreen();
    expect(onBlockError).toHaveBeenCalledWith('picks', expect.objectContaining({ message: 'boom' }));
  });

  test('a new layout gives the same block another chance', async () => {
    await render(<LayoutRenderer layout={layoutOf(grid)} host={brokenHost} />);
    expect(screen.queryByText('Besan laddoo')).toBeNull();
    await screen.rerender(<LayoutRenderer layout={layoutOf({ ...grid })} host={host} />);
    expect(screen.getByText('Besan laddoo')).toBeOnTheScreen();
  });
});
