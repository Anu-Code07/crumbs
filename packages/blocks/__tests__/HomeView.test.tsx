import { fireEvent, render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import christmas from '../examples/christmas.json';
import diwali from '../examples/diwali.json';
import everyday from '../examples/everyday.json';
import { HomeView } from '../HomeView';
import type { BlockHost } from '../host';
import { bundledProducts } from '../products';
import { parseLayout, type Layout } from '../schema';

const products = Object.fromEntries(bundledProducts.map((p) => [p.id, p]));
const host: BlockHost = {
  products,
  onNavigate: jest.fn(),
  onCopyCode: jest.fn(async () => true),
};
const shownIds = () => screen.queryAllByTestId(/^(block-|mine)/).map((view) => view.props.testID);
const text = (id: string) => ({ id, type: 'text' as const, body: `Text ${id}` });

test.each([
  ['everyday', everyday],
  ['diwali', diwali],
  ['christmas', christmas],
])("shows every %s block, with the app's own content between the slots", async (_name, json) => {
  const result = parseLayout(json);
  if (!result.ok) throw new Error(result.reason);
  const { layout } = result;
  await render(<HomeView layout={layout} host={host} middle={<Text testID="mine">Mine</Text>} />);
  const ids = (blocks: { id: string }[]) => blocks.map((b) => `block-${b.id}`);
  expect(shownIds()).toEqual([...ids(json.slots.top), 'mine', ...ids(json.slots.bottom)]);
});

test('says once when the user leaves the top, and once when they return', async () => {
  const onAtTopChange = jest.fn();
  const layout: Layout = { theme: 'everyday', slots: { top: [text('a')], bottom: [] } };
  await render(
    <HomeView
      layout={layout}
      host={host}
      onAtTopChange={onAtTopChange}
      header={<Text>Top</Text>}
    />,
  );
  for (const y of [3, 40, 90, 20, 0]) {
    await fireEvent.scroll(screen.getByText('Top'), { nativeEvent: { contentOffset: { y } } });
  }
  expect(onAtTopChange.mock.calls).toEqual([[false], [true]]);
});

test('leaves no gap for a grid whose products are all gone', async () => {
  const grid = { id: 'picks', type: 'grid' as const, productIds: ['gone'] };
  const layout: Layout = {
    theme: 'everyday',
    slots: { top: [text('a'), grid], bottom: [text('b')] },
  };
  await render(<HomeView layout={layout} host={host} />);
  expect(shownIds()).toEqual(['block-a', 'block-b']);
});
