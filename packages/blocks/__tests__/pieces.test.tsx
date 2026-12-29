import { fireEvent, render, screen } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';
import { HomeView } from '../HomeView';
import type { BlockHost } from '../host';
import { bundledProducts } from '../products';
import { parseLayout } from '../schema';
import { themes } from '../theme';

const host = {
  products: Object.fromEntries(bundledProducts.map((p) => [p.id, p])),
  onNavigate: jest.fn(),
  onCopyCode: jest.fn(async () => true),
} satisfies BlockHost;

const show = (...top: unknown[]) => {
  const result = parseLayout({ schemaVersion: 1, theme: 'everyday', slots: { top } });
  if (!result.ok) throw new Error(result.reason);
  expect(result.skipped).toEqual([]);
  return render(<HomeView layout={result.layout} host={host} />);
};
const group = (id: string, background: string, ...children: unknown[]) => ({
  id,
  type: 'group',
  direction: 'column',
  background,
  children,
});
const heading = (id: string, text: string) => ({ id, type: 'heading', text });
const colorOf = (text: string) => StyleSheet.flatten(screen.getByText(text).props.style).color;

test('the server can build a card nobody shipped', async () => {
  await show(
    group(
      'offer',
      'hero',
      heading('h', 'Midnight box'),
      { id: 'p', type: 'paragraph', text: 'Six doughnuts, still warm.' },
      { id: 'pic', type: 'picture', art: 'doughnut', size: 'm' },
      { id: 'b', type: 'button', label: 'Order now', href: '/category/doughnuts' },
    ),
  );
  expect(screen.getByRole('header', { name: 'Midnight box' })).toBeOnTheScreen();
  expect(screen.getByText('Six doughnuts, still warm.')).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('link', { name: 'Order now' }));
  expect(host.onNavigate).toHaveBeenCalledWith('/category/doughnuts', 'b');
});

test('text stays readable on whatever it sits on, however deep', async () => {
  const { everyday } = themes;
  await show(
    heading('a', 'On the page'),
    group('g', 'hero', heading('b', 'On blue'), group('n', 'none', heading('c', 'Still on blue'))),
  );
  expect(colorOf('On the page')).toBe(everyday.ink);
  expect(colorOf('On blue')).toBe(everyday.heroInk);
  expect(colorOf('Still on blue')).toBe(everyday.heroInk);
});

test('a product piece shows the live price, never one from the layout', async () => {
  await show(group('g', 'card', { id: 'p', type: 'product', productId: 'besan-laddoo', price: 1 }));
  expect(screen.getByRole('link', { name: 'Besan laddoo, ₹392, was ₹560' })).toBeOnTheScreen();
});

test('a group whose only product is gone leaves nothing behind', async () => {
  await show(
    group('g', 'card', { id: 'p', type: 'product', productId: 'gone' }),
    heading('h', 'Hello'),
  );
  expect(screen.queryByTestId('block-g')).toBeNull();
  expect(screen.getByText('Hello')).toBeOnTheScreen();
});
