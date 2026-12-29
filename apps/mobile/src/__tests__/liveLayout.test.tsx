import everyday from '@crumbs/blocks/examples/everyday.json';
import { act, renderHook } from '@testing-library/react-native';
import { AppState } from 'react-native';
import {
  useLiveLayout,
  type LayoutCache,
  type LayoutSource,
  type Release,
} from '../data/useLiveLayout';

const doc = (id: string) => ({
  versionId: `version-${id}`,
  trialId: null,
  layout: { schemaVersion: 1, theme: 'everyday', slots: { top: [{ id, type: 'text', body: id }] } },
});
const flush = () => act(async () => {});

function fakes(live: Release[], cached: string | null = null) {
  const server = { live, offline: false, notify: () => {}, stopped: false };
  const source: LayoutSource = {
    fetchLive: async () => {
      if (server.offline) throw new Error('offline');
      return server.live;
    },
    onChange: (listener) => {
      server.notify = listener;
      return () => {
        server.stopped = true;
      };
    },
  };
  const store = { value: cached };
  const cache: LayoutCache = {
    read: async () => store.value,
    write: async (raw) => {
      store.value = raw;
    },
  };
  return { server, source, store, cache };
}

async function start(live: Release | null, cached?: string, offline = false) {
  const all = fakes(live ? [live] : [], cached);
  all.server.offline = offline;
  const hook = await renderHook(() => useLiveLayout(all.source, all.cache));
  await flush();
  const shown = () => hook.result.current.layout.slots.top[0]?.id;
  const publish = async (...next: Release[]) => {
    all.server.live = next;
    // Not awaited: one test leaves an answer hanging on purpose.
    await act(async () => void all.server.notify());
  };
  const settle = (value: boolean) => act(async () => hook.result.current.setSettled(value));
  return { ...all, hook, shown, publish, settle };
}

beforeEach(() => jest.spyOn(console, 'warn').mockImplementation(() => {}));
afterEach(() => jest.restoreAllMocks());

test('shows the live layout and keeps it for next time', async () => {
  const { shown, store } = await start(doc('live'));
  expect(shown()).toBe('live');
  expect(JSON.parse(store.value!)).toEqual(doc('live'));
});

test('knows which version is on screen, also when it came from the cache', async () => {
  const { hook, publish } = await start(doc('one'));
  expect(hook.result.current.versionId).toBe('version-one');
  await publish({ versionId: 'bad', trialId: null, layout: { schemaVersion: 99 } });
  expect(hook.result.current.versionId).toBe('version-one');
  const offline = await start(null, JSON.stringify(doc('cached')), true);
  expect(offline.hook.result.current.versionId).toBe('version-cached');
  const bundled = await start(null, undefined, true);
  expect(bundled.hook.result.current.versionId).toBeNull();
});

test('a publish changes the screen while the app is open', async () => {
  const { shown, publish } = await start(doc('one'));
  await publish(doc('two'));
  expect(shown()).toBe('two');
});

test('offline, it starts from the cached layout', async () => {
  const { shown } = await start(null, JSON.stringify(doc('cached')), true);
  expect(shown()).toBe('cached');
});

test.each([
  ['nothing cached', undefined],
  ['a damaged cache', '{"schema'],
])('offline with %s, it starts from the bundled layout', async (_name, cached) => {
  const { shown } = await start(null, cached, true);
  expect(shown()).toBe(everyday.slots.top[0]!.id);
});

test('a bad publish changes neither the screen nor the cache', async () => {
  const { shown, store, publish } = await start(doc('good'));
  await publish({ versionId: 'bad', trialId: null, layout: { schemaVersion: 99 } });
  expect(shown()).toBe('good');
  expect(store.value).toBe(JSON.stringify(doc('good')));
});

test('a phone that cannot read the version on trial gets the one everyone else has', async () => {
  const { hook, shown, store, publish } = await start(doc('one'));
  await publish({ versionId: 'trial', trialId: 'trial', layout: { schemaVersion: 99 } }, doc('two'));
  expect(shown()).toBe('two');
  expect(hook.result.current.versionId).toBe('version-two');
  expect(JSON.parse(store.value!)).toEqual(doc('two'));
});

test('a trial starting is noticed even when this phone keeps the same version', async () => {
  const { hook, shown, publish } = await start(doc('one'));
  await publish({ ...doc('one'), trialId: 'version-two' });
  expect(shown()).toBe('one');
  expect(hook.result.current.trialId).toBe('version-two');
});

test('a cache written before trials existed still works', async () => {
  const { trialId: _, ...old } = doc('cached');
  const { hook, shown } = await start(null, JSON.stringify(old), true);
  expect(shown()).toBe('cached');
  expect(hook.result.current.trialId).toBeNull();
});

test('a new layout waits until Home is back at the top', async () => {
  const { shown, publish, settle } = await start(doc('one'));
  await settle(false);
  await publish(doc('two'));
  expect(shown()).toBe('one');
  await settle(true);
  expect(shown()).toBe('two');
});

test('a rollback cancels a layout that was still waiting', async () => {
  const { shown, publish, settle } = await start(doc('one'));
  await settle(false);
  await publish(doc('two'));
  await publish(doc('one'));
  await settle(true);
  expect(shown()).toBe('one');
});

test('a slow old answer does not replace a newer one', async () => {
  const { source, shown, publish } = await start(doc('one'));
  let answerSlowly = (_: Release[]) => {};
  const slow = new Promise<Release[]>((resolve) => (answerSlowly = resolve));
  const normal = source.fetchLive;
  source.fetchLive = () => slow;
  await publish();
  source.fetchLive = normal;
  await publish(doc('new'));
  await act(async () => answerSlowly([doc('old')]));
  expect(shown()).toBe('new');
});

test('a good answer is used even when a later request fails', async () => {
  const { server, source, shown, publish } = await start(doc('one'));
  let answer = (_: Release[]) => {};
  source.fetchLive = () => new Promise((resolve) => (answer = resolve));
  await publish();
  source.fetchLive = async () => {
    throw new Error('offline');
  };
  await publish();
  expect(server.stopped).toBe(false);
  await act(async () => answer([doc('two')]));
  expect(shown()).toBe('two');
});

test('tries again by itself after a failure', async () => {
  jest.useFakeTimers();
  const { server, shown } = await start(doc('live'), undefined, true);
  server.offline = false;
  await act(async () => jest.advanceTimersByTime(2_500));
  expect(shown()).toBe('live');
  jest.useRealTimers();
});

test('the cache ends with the newest layout, even when saving is slow', async () => {
  const { store, cache, publish } = await start(doc('zero'));
  const finish: (() => void)[] = [];
  cache.write = (raw) =>
    new Promise((resolve) =>
      finish.push(() => {
        store.value = raw;
        resolve();
      }),
    );
  await publish(doc('one'));
  await publish(doc('two'));
  // Whatever has started by now finishes in the wrong order.
  for (let i = 0; i < 2; i += 1)
    await act(async () =>
      finish
        .splice(0)
        .reverse()
        .forEach((f) => f()),
    );
  expect(JSON.parse(store.value!)).toEqual(doc('two'));
});

test('asks again when the app comes back to the foreground', async () => {
  const listen = jest.spyOn(AppState, 'addEventListener');
  const { server, shown } = await start(doc('one'));
  server.live = [doc('two')];
  await act(async () => listen.mock.calls.forEach(([, listener]) => listener('active')));
  expect(shown()).toBe('two');
});

test('stops listening when it goes away', async () => {
  const { hook, server } = await start(doc('one'));
  await hook.unmount();
  expect(server.stopped).toBe(true);
});
