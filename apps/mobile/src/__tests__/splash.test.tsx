import { act, render, screen } from '@testing-library/react-native';
import { SplashOverlay } from '../components/SplashOverlay';

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

const hidden = { includeHiddenElements: true };

test('the splash covers the app, then gets out of the way', async () => {
  await render(<SplashOverlay />);
  expect(screen.getByTestId('splash', hidden)).toBeTruthy();
  await act(() => jest.advanceTimersByTime(1000));
  expect(screen.queryByTestId('splash', hidden)).toBeNull();
});

test('the splash never blocks touches or screen readers', async () => {
  await render(<SplashOverlay />);
  expect(screen.getByTestId('splash', hidden).props.pointerEvents).toBe('none');
  expect(screen.queryByTestId('splash')).toBeNull();
});
