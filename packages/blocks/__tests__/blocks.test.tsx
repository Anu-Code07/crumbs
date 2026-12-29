import { act, fireEvent, render, screen } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { AccessibilityInfo, StyleSheet } from 'react-native';
import { Banner } from '../blocks/Banner';
import { Carousel } from '../blocks/Carousel';
import { Countdown } from '../blocks/Countdown';
import { Coupon } from '../blocks/Coupon';
import { Grid } from '../blocks/Grid';
import { TextCard } from '../blocks/TextCard';
import type { BlockHost } from '../host';
import { bundledProducts } from '../products';
import { ThemeProvider } from '../ThemeContext';

const host = {
  products: Object.fromEntries(bundledProducts.map((p) => [p.id, p])),
  onNavigate: jest.fn(),
  onCopyCode: jest.fn(async (): Promise<boolean> => true),
} satisfies BlockHost;

const show = (ui: ReactElement) => render(<ThemeProvider name="diwali">{ui}</ThemeProvider>);

beforeEach(() => jest.clearAllMocks());

test('banner opens its link', async () => {
  await show(
    <Banner
      host={host}
      block={{
        id: 'hero',
        type: 'banner',
        headline: 'Doughnuts before noon',
        art: 'doughnut',
        cta: { label: 'Shop doughnuts', href: '/category/doughnuts' },
      }}
    />,
  );
  expect(screen.getByText('Doughnuts before noon')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('Shop doughnuts'));
  expect(host.onNavigate).toHaveBeenCalledWith('/category/doughnuts', 'hero');
});

test('carousel opens a category', async () => {
  await show(
    <Carousel host={host} block={{ id: 'c', type: 'carousel', categories: ['cakes', 'boxes'] }} />,
  );
  await fireEvent.press(screen.getByRole('link', { name: 'Cakes' }));
  expect(host.onNavigate).toHaveBeenCalledWith('/category/cakes', 'c');
});

describe('grid', () => {
  const grid = (...productIds: string[]) => (
    <Grid host={host} block={{ id: 'g', type: 'grid', productIds }} />
  );

  test('shows the sale price with the old price struck through', async () => {
    await show(grid('besan-laddoo'));
    expect(screen.getByText('₹392')).toBeOnTheScreen();
    expect(screen.getByText('₹560')).toHaveStyle({ textDecorationLine: 'line-through' });
    await fireEvent.press(screen.getByRole('link', { name: 'Besan laddoo, ₹392, was ₹560' }));
    expect(host.onNavigate).toHaveBeenCalledWith('/product/besan-laddoo', 'g');
  });

  test('ignores products it cannot find', async () => {
    await show(grid('gone', 'kaju-katli'));
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  test('renders nothing when no product can be found', async () => {
    await show(grid('gone', 'constructor', 'toString'));
    expect(screen.toJSON()).toBeNull();
  });

  test('keeps the last card half width when the count is odd', async () => {
    await show(grid('besan-laddoo', 'kaju-katli', 'plum-cake'));
    const last = screen.getByRole('link', { name: /Plum cake/ });
    expect(StyleSheet.flatten(last.props.style)).toMatchObject({ flex: 1 });
    expect(last.parent?.children).toHaveLength(2);
  });
});

describe('coupon', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  const coupon = (code: string) => (
    <Coupon
      host={host}
      block={{ id: 'c', type: 'coupon', title: '₹150 off', detail: 'On orders over ₹1,000', code }}
    />
  );

  test('says when copying did not work', async () => {
    const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
    host.onCopyCode.mockResolvedValueOnce(false);
    await show(coupon('ROSHNI'));
    await fireEvent.press(screen.getByRole('button', { name: 'Copy code ROSHNI' }));
    expect(screen.queryByText('Copied')).toBeNull();
    expect(screen.getByText('Not copied')).toBeOnTheScreen();
    expect(announce).toHaveBeenCalledWith('Code not copied');
    announce.mockRestore();
  });

  test('moves a long code below the words instead of squeezing them', async () => {
    await show(coupon('ROSHNI'));
    expect(screen.getByTestId('coupon')).toHaveStyle({ flexDirection: 'row' });
    await show(coupon('CHRISTMAS100'));
    expect(screen.getByTestId('coupon')).toHaveStyle({ flexDirection: 'column' });
  });

  test('copies its code, says so, then offers it again', async () => {
    await show(coupon('ROSHNI'));
    await fireEvent.press(screen.getByRole('button', { name: 'Copy code ROSHNI' }));
    expect(host.onCopyCode).toHaveBeenCalledWith('ROSHNI', 'c');
    expect(screen.getByText('Copied')).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(2000));
    expect(screen.getByText('ROSHNI')).toBeOnTheScreen();
  });
});

describe('countdown', () => {
  const start = Date.parse('2027-10-29T12:00:30+05:30');
  const ending = (endsAt: string) => (
    <Countdown host={host} block={{ id: 't', type: 'countdown', label: 'Sale ends in', endsAt }} />
  );
  const tick = (ms: number) => act(() => jest.advanceTimersByTime(ms));

  // Counts only our one-second tickers. jest.getTimerCount() also sees React's scheduler.
  const tickers = new Set<unknown>();

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(start);
    tickers.clear();
    const { setInterval: realSet, clearInterval: realClear } = globalThis;
    jest.spyOn(globalThis, 'setInterval').mockImplementation(((fn: () => void, ms?: number) => {
      const id = realSet(fn, ms);
      if (ms === 1000) tickers.add(id);
      return id;
    }) as typeof setInterval);
    jest.spyOn(globalThis, 'clearInterval').mockImplementation((id) => {
      tickers.delete(id);
      realClear(id);
    });
  });
  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  test('ticks on screen without changing what is spoken every second', async () => {
    await show(ending('2027-10-29T14:01:45+05:30'));
    const spoken = 'Sale ends in 2 hours 1 minute 15 seconds';
    expect(screen.getByLabelText(spoken)).toBeOnTheScreen();
    await tick(3000);
    expect(screen.getByText('12', { includeHiddenElements: true })).toBeTruthy();
    expect(screen.getByLabelText(spoken)).toBeOnTheScreen();
  });

  test('keeps the spoken minutes right when showing days', async () => {
    await show(ending('2027-11-08T12:50:30+05:30'));
    expect(screen.getByLabelText('Sale ends in 10 days 0 hours 50 minutes')).toBeOnTheScreen();
    await tick(30 * 60_000);
    expect(screen.getByLabelText('Sale ends in 10 days 0 hours 20 minutes')).toBeOnTheScreen();
  });

  test('stops at zero and stops ticking', async () => {
    await show(ending('2027-10-29T12:00:32+05:30'));
    await tick(5000);
    expect(screen.getAllByText('00', { includeHiddenElements: true })).toHaveLength(3);
    expect(tickers.size).toBe(0);
  });

  test('shows the right time at once when a finished sale is extended', async () => {
    const wrap = (endsAt: string) => <ThemeProvider name="diwali">{ending(endsAt)}</ThemeProvider>;
    await render(wrap('2027-10-29T12:00:32+05:30'));
    await tick(5000); // Let the countdown finish and stop its timer first.
    await tick(3_595_000);
    await screen.rerender(wrap('2027-10-29T15:00:30+05:30'));
    expect(screen.getByLabelText('Sale ends in 2 hours 0 minutes 0 seconds')).toBeOnTheScreen();
  });

  test('stops ticking when removed', async () => {
    await show(ending('2027-10-29T14:00:00+05:30'));
    expect(tickers.size).toBe(1);
    await screen.unmount();
    expect(tickers.size).toBe(0);
  });
});

test('text card shows its sentence', async () => {
  await show(
    <TextCard host={host} block={{ id: 't', type: 'text', body: 'Baked this morning.' }} />,
  );
  expect(screen.getByText('Baked this morning.')).toBeOnTheScreen();
});
