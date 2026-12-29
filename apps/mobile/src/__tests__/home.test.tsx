import { HomeHeader } from '@crumbs/blocks';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';
import { Pressable, Text } from 'react-native';
import { BagProvider, useBag } from '../bag/BagContext';

const open = (initialUrl: string) => renderRouter('./app', { initialUrl });

test('home shows the bundled everyday layout', async () => {
  await open('/');
  expect(screen.getByText('Doughnuts before noon')).toBeOnTheScreen();
  expect(screen.getByText('Baked this morning, at your door by evening.')).toBeOnTheScreen();
});

test('the banner opens its category', async () => {
  await open('/');
  await fireEvent.press(screen.getByText('Shop doughnuts'));
  expect(screen).toHavePathname('/category/doughnuts');
  expect(screen.getByRole('header', { name: 'Doughnuts' })).toBeOnTheScreen();
});

test('long-pressing the title cycles the themes in development', async () => {
  await open('/');
  await fireEvent(screen.getByText('Crumbs'), 'longPress');
  expect(screen.getByText('Laddoos for all, 30% off')).toBeOnTheScreen();
  await fireEvent(screen.getByText('Crumbs'), 'longPress');
  expect(screen.getByText('Gingerbread is back, 20% off')).toBeOnTheScreen();
});

test('tabs open Saved and Orders, and mark the current one', async () => {
  await open('/');
  expect(screen.getByRole('tab', { name: 'Shop' })).toBeSelected();
  await fireEvent.press(screen.getByRole('tab', { name: 'Saved' }));
  expect(screen).toHavePathname('/saved');
  expect(screen.getByRole('tab', { name: 'Saved' })).toBeSelected();
  await fireEvent.press(screen.getByRole('tab', { name: 'Orders' }));
  expect(screen).toHavePathname('/orders');
});

test('a category lists its products', async () => {
  await open('/category/cakes');
  expect(screen.getByText('Pista éclair')).toBeOnTheScreen();
  expect(screen.getByText('Plum cake')).toBeOnTheScreen();
  expect(screen.queryByText('Kaju katli')).toBeNull();
});

test('an empty category says so', async () => {
  await open('/category/pies');
  expect(screen.getByText('Nothing here yet')).toBeOnTheScreen();
});

test('a sale lists only reduced products', async () => {
  await open('/sale/diwali');
  expect(screen.getByRole('header', { name: 'On sale' })).toBeOnTheScreen();
  expect(screen.getByText('Kaju katli')).toBeOnTheScreen();
  expect(screen.queryByText('Strawberry ring')).toBeNull();
});

test('an address that does not exist offers a way back', async () => {
  await open('/nope');
  await fireEvent.press(screen.getByRole('button', { name: 'Back to shop' }));
  expect(screen).toHavePathname('/');
});

test('the bag strip appears between the server blocks once there is something in it', async () => {
  await open('/');
  expect(screen.queryByText(/in your bag/)).toBeNull();
  await fireEvent.press(screen.getByRole('link', { name: /Strawberry ring/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Add to bag' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Back' }));
  expect(screen.getByLabelText('1 dessert in your bag, ₹120')).toBeOnTheScreen();
  const order = screen
    .getAllByTestId(/^(block-categories|bag-strip|block-picks)$/)
    .map((view) => view.props.testID);
  expect(order).toEqual(['block-categories', 'bag-strip', 'block-picks']);
});

test('the bag counts what was added and hides its badge at zero', async () => {
  function AddButton() {
    const { add } = useBag();
    return (
      <Pressable onPress={() => add('plum-cake')}>
        <Text>add</Text>
      </Pressable>
    );
  }
  function Header() {
    return <HomeHeader bagCount={useBag().count} />;
  }
  await render(
    <BagProvider>
      <Header />
      <AddButton />
    </BagProvider>,
  );
  expect(screen.getByLabelText('Bag, 0 items')).toBeOnTheScreen();
  expect(screen.queryByText('0', { includeHiddenElements: true })).toBeNull();
  await fireEvent.press(screen.getByText('add'));
  expect(screen.getByLabelText('Bag, 1 item')).toBeOnTheScreen();
  await fireEvent.press(screen.getByText('add'));
  expect(screen.getByLabelText('Bag, 2 items')).toBeOnTheScreen();
});
