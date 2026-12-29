import everyday from '@crumbs/blocks/examples/everyday.json';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { renderRouter } from 'expo-router/testing-library';

const mockRecord = jest.fn(async (_event: unknown) => {});
const mockServer = { trialId: null as string | null, notify: () => {} };
jest.mock('../data/supabase', () => ({
  layoutSource: {
    fetchLive: async () => [
      {
        versionId: 'v1',
        trialId: mockServer.trialId,
        layout: jest.requireActual('@crumbs/blocks/examples/everyday.json'),
      },
    ],
    onChange: (listener: () => void) => {
      mockServer.notify = listener;
      return () => {};
    },
  },
  layoutCache: { read: async () => null, write: async () => {} },
  recordEvent: (event: unknown) => mockRecord(event),
}));

const banner = everyday.slots.top[0]!.id;
const events = () => mockRecord.mock.calls.map(([event]) => event);
const start = async () => {
  await renderRouter('./app', { initialUrl: '/' });
  await act(async () => {});
};
beforeEach(() => {
  mockRecord.mockClear();
  mockServer.trialId = null;
});

test('counts the view, the tap and the bag add for the version on screen, once each', async () => {
  await start();
  expect(events()).toEqual([{ versionId: 'v1', type: 'view', blockId: null }]);
  await fireEvent.press(screen.getByText('Shop doughnuts'));
  expect(events()[1]).toEqual({ versionId: 'v1', type: 'tap', blockId: banner });
  await fireEvent.press(screen.getByText('Strawberry ring'));
  await fireEvent.press(screen.getByText('Add to bag'));
  await fireEvent.press(screen.getByText('Added'));
  expect(events().slice(2)).toEqual([{ versionId: 'v1', type: 'add_to_bag', blockId: null }]);
});

test('counts the view again when a trial starts, so both sides are measured from then on', async () => {
  await start();
  mockServer.trialId = 'v2';
  await act(async () => mockServer.notify());
  const view = { versionId: 'v1', type: 'view', blockId: null };
  expect(events()).toEqual([view, view]);
});

test('an event that cannot be sent disturbs nobody, and is tried again next time', async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await start();
  mockRecord.mockRejectedValueOnce(new Error('offline'));
  await fireEvent.press(screen.getByText('Shop doughnuts'));
  expect(screen).toHavePathname('/category/doughnuts');
  await fireEvent.press(screen.getByLabelText(/back/i));
  await fireEvent.press(screen.getByText('Shop doughnuts'));
  expect(events().filter((event) => (event as { type: string }).type === 'tap')).toHaveLength(2);
  jest.restoreAllMocks();
});
