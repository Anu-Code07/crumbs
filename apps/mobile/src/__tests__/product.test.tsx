import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter, testRouter } from 'expo-router/testing-library';
import * as Haptics from 'expo-haptics';
import { AccessibilityInfo } from 'react-native';
import { nextBites } from '../product/doughnut';

jest.mock('expo-haptics', () => ({
  ImpactFeedbackStyle: { Medium: 'medium' },
  impactAsync: jest.fn(() => Promise.resolve()),
}));

const open = (id: string) => renderRouter('./app', { initialUrl: `/product/${id}` });
const press = (name: string) => fireEvent.press(screen.getByRole('button', { name }));

beforeEach(() => jest.clearAllMocks());

test('bites run 0, 1, 2, 3 and start again', () => {
  expect(nextBites(0)).toBe(1);
  expect(nextBites(1)).toBe(2);
  expect(nextBites(2)).toBe(3);
  expect(nextBites(3)).toBe(0);
});

test('three bites finish the doughnut, then a fresh one arrives', async () => {
  await open('strawberry-ring');
  expect(screen.getByLabelText('Strawberry doughnut, whole')).toBeOnTheScreen();
  await press('Take a bite');
  await press('Take a bite');
  expect(screen.getByLabelText('Strawberry doughnut, 2 of 3 bites taken')).toBeOnTheScreen();
  await press('Take a bite');
  expect(screen.getByLabelText('Strawberry doughnut, 3 of 3 bites taken')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Take a bite' })).toBeNull();
  await press('Fresh one');
  expect(screen.getByLabelText('Strawberry doughnut, whole')).toBeOnTheScreen();
});

test('each bite gives one haptic, and a fresh doughnut gives none', async () => {
  await open('strawberry-ring');
  for (const name of ['Take a bite', 'Take a bite', 'Take a bite', 'Fresh one']) await press(name);
  expect(Haptics.impactAsync).toHaveBeenCalledTimes(3);
});

test('a flavour changes the name and the icing', async () => {
  await open('strawberry-ring');
  expect(screen.getByRole('radio', { name: 'Strawberry' })).toBeChecked();
  await fireEvent.press(screen.getByRole('radio', { name: 'Pista' }));
  expect(screen.getByRole('header', { name: 'Pista ring' })).toBeOnTheScreen();
  expect(screen.getByLabelText('Pista doughnut, whole')).toBeOnTheScreen();
  expect(screen.getByRole('radio', { name: 'Pista' })).toBeChecked();
});

test('other desserts have no bite and no flavours', async () => {
  await open('kaju-katli');
  expect(screen.getByRole('header', { name: 'Kaju katli' })).toBeOnTheScreen();
  expect(screen.getByText('₹490')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Take a bite' })).toBeNull();
  expect(screen.queryAllByRole('radio')).toHaveLength(0);
});

test('add to bag shows up on home', async () => {
  await renderRouter('./app', { initialUrl: '/' });
  await fireEvent.press(screen.getByRole('link', { name: /Strawberry ring/ }));
  await press('Add to bag');
  await press('Back');
  expect(screen).toHavePathname('/');
  expect(screen.getByLabelText('Bag, 1 item')).toBeOnTheScreen();
});

test('add to bag confirms each tap, then offers itself again', async () => {
  const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility');
  await open('plum-cake');
  jest.useFakeTimers();
  try {
    await press('Add to bag');
    expect(announce).toHaveBeenLastCalledWith('Added to bag, 1 item');
    await act(() => jest.advanceTimersByTime(1500));
    await press('Added');
    expect(announce).toHaveBeenLastCalledWith('Added to bag, 2 items');
    // The second tap restarts the wait, so the first tap's timer must not end it early.
    await act(() => jest.advanceTimersByTime(1500));
    expect(screen.getByRole('button', { name: 'Added' })).toBeOnTheScreen();
    await act(() => jest.advanceTimersByTime(500));
    expect(screen.getByRole('button', { name: 'Add to bag' })).toBeOnTheScreen();
  } finally {
    jest.useRealTimers();
    announce.mockRestore();
  }
});

test('the arrow goes back one screen, and "Back to shop" goes all the way', async () => {
  await renderRouter('./app', { initialUrl: '/' });
  await fireEvent.press(screen.getByRole('link', { name: 'Cakes' }));
  await fireEvent.press(screen.getByRole('link', { name: /Plum cake/ }));
  await press('Back');
  expect(screen).toHavePathname('/category/cakes');
  await testRouter.push('/product/cronut');
  await press('Back to shop');
  expect(screen).toHavePathname('/');
});

test.each(['cronut', 'constructor'])('an unknown dessert (%s) offers a way back', async (id) => {
  await open(id);
  expect(screen.getByText("We can't find that dessert")).toBeOnTheScreen();
  await press('Back to shop');
  expect(screen).toHavePathname('/');
});
