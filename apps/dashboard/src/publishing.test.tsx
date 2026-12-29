import type { Layout } from '@crumbs/blocks/schema';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { App } from './App';
import type { Published, Server, Version } from './server';
import { examples } from './examples';
import { STORAGE_KEY, toDocument } from './storage';

function fakeServer({ signedIn = true } = {}) {
  const state = {
    versions: [] as Version[],
    live: 0,
    rollout: null as Published['rollout'],
    fail: '',
  };
  let tell = (_: boolean) => {};
  const check = () => {
    if (state.fail) throw new Error(state.fail);
  };
  const server: Server = {
    onSignedIn: (listener) => {
      tell = listener;
      listener(signedIn);
      return () => {};
    },
    signIn: async (_email, password) => {
      if (password !== 'right') throw new Error('Invalid login credentials');
      tell(true);
    },
    signOut: async () => tell(false),
    load: async () => ({
      versions: [...state.versions],
      liveNumber: state.live || null,
      rollout: state.rollout,
    }),
    publish: async (layout: Layout, expected, percent) => {
      check();
      if (expected !== (state.live || null)) throw new Error('Someone else published');
      const number = state.versions.length + 1;
      // Postgres stores jsonb with its own key order, so send one back.
      const { slots, theme, schemaVersion } = toDocument(layout);
      state.versions.unshift({
        number,
        layout: { theme, slots, schemaVersion },
        createdAt: '2026-12-29T10:00:00Z',
        results: { phones: 0, tapped: 0, added: 0 },
      });
      const everyone = state.rollout?.fallbackNumber ?? state.live;
      state.rollout = percent < 100 ? { percent, fallbackNumber: everyone } : null;
      state.live = number;
    },
    setRollout: async (percent, expected) => {
      check();
      if (expected !== state.live) throw new Error('Someone else published');
      state.rollout = percent < 100 && state.rollout ? { ...state.rollout, percent } : null;
    },
    rollBack: async (number) => {
      check();
      state.rollout = null;
      state.live = number;
    },
  };
  return { server, state };
}

const button = (name: string) => screen.findByRole('button', { name });
beforeEach(() => localStorage.clear());
afterEach(cleanup);

test('publish makes a version live, and the status follows the draft', async () => {
  const { server, state } = fakeServer();
  render(<App server={server} />);
  expect(await screen.findByText('Not published yet')).toBeTruthy();
  await userEvent.click(await button('Publish'));
  expect(await screen.findByText('Live on phones')).toBeTruthy();
  expect(state.live).toBe(1);
  await userEvent.click(await button('Diwali'));
  expect(await screen.findByText('Unpublished changes')).toBeTruthy();
});

test('rolling back makes an older version live and keeps the draft', async () => {
  const { server, state } = fakeServer();
  render(<App server={server} />);
  await userEvent.click(await button('Publish'));
  await screen.findByText('Live on phones');
  await userEvent.click(await button('Diwali'));
  await userEvent.click(await button('Publish'));
  await userEvent.click(await button('Roll back to version 1'));
  await button('Roll back to version 2');
  expect(state.live).toBe(1);
  expect((await button('Diwali')).getAttribute('aria-pressed')).toBe('true');
  expect(await screen.findByText('Unpublished changes')).toBeTruthy();
});

test('a failed publish says so and changes nothing', async () => {
  const { server, state } = fakeServer();
  render(<App server={server} />);
  state.fail = 'Only admins can publish';
  await userEvent.click(await button('Publish'));
  expect((await screen.findByRole('alert')).textContent).toContain('Only admins can publish');
  expect(screen.getByText('Not published yet')).toBeTruthy();
});

test('signing in is required before publishing', async () => {
  const { server } = fakeServer({ signedIn: false });
  render(<App server={server} />);
  expect(screen.queryByRole('button', { name: 'Publish' })).toBeNull();
  await userEvent.type(screen.getByLabelText('Email'), 'a@b.invalid');
  await userEvent.type(screen.getByLabelText('Password'), 'wrong');
  await userEvent.click(await button('Sign in'));
  expect((await screen.findByRole('alert')).textContent).toContain('Invalid login credentials');
  await userEvent.clear(screen.getByLabelText('Password'));
  await userEvent.type(screen.getByLabelText('Password'), 'right');
  await userEvent.click(await button('Sign in'));
  expect(await button('Publish')).toBeTruthy();
});

test('a new browser starts from what is live, not from the sample', async () => {
  const { server } = fakeServer();
  await server.publish(examples.diwali, null, 100);
  render(<App server={server} />);
  expect(await screen.findByText('Live on phones')).toBeTruthy();
  expect((await button('Diwali')).getAttribute('aria-pressed')).toBe('true');
  // Nothing was edited, so nothing is kept that could go stale.
  expect(localStorage.length).toBe(0);
});

test('a draft in progress is kept, and any version can be opened instead', async () => {
  const { server } = fakeServer();
  await server.publish(examples.diwali, null, 100);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(toDocument(examples.christmas)));
  render(<App server={server} />);
  expect(await screen.findByText('Unpublished changes')).toBeTruthy();
  await userEvent.click(await button('Edit version 1'));
  expect(await screen.findByText('Live on phones')).toBeTruthy();
});

test('publishing over a version you have not seen is refused', async () => {
  const { server, state } = fakeServer();
  render(<App server={server} />);
  await button('Publish');
  await server.publish(examples.christmas, null, 100);
  await userEvent.click(await button('Publish'));
  expect((await screen.findByRole('alert')).textContent).toContain('Someone else published');
  expect(state.live).toBe(1);
  // It shows the version that got in the way, so it can be opened or replaced on purpose.
  expect(await button('Edit version 1')).toBeTruthy();
});

/** Version 1 is on every phone, and Diwali has just gone to 10% of them as version 2. */
async function startRollout() {
  const fake = fakeServer();
  await fake.server.publish(examples.everyday, null, 100);
  render(<App server={fake.server} />);
  await screen.findByText('Live on phones');
  await userEvent.click(await button('Diwali'));
  await userEvent.selectOptions(screen.getByLabelText('Publish to'), '10');
  await userEvent.click(await button('Publish'));
  await screen.findByText('Live on 10% of phones');
  return fake;
}

test('the first publish goes to everyone, because there is nothing to fall back to', async () => {
  render(<App server={fakeServer().server} />);
  await button('Publish');
  expect(screen.queryByLabelText('Publish to')).toBeNull();
});

test('a rollout can be widened until it reaches everyone', async () => {
  const { state } = await startRollout();
  expect(state.rollout).toEqual({ percent: 10, fallbackNumber: 1 });
  expect(screen.getByText('Version 2 is on 10% of phones. The rest have version 1.')).toBeTruthy();
  expect(screen.getByText('Their results count from the start of this rollout.')).toBeTruthy();
  await userEvent.click(await button('Widen to 50%'));
  expect(await screen.findByText('Live on 50% of phones')).toBeTruthy();
  await userEvent.click(await button('Widen to everyone'));
  expect(await screen.findByText('Live on phones')).toBeTruthy();
  expect(state.rollout).toBeNull();
  expect(state.live).toBe(2);
});

test('stopping a rollout returns everyone to the version before', async () => {
  const { state } = await startRollout();
  await userEvent.click(await button('Stop'));
  await button('Roll back to version 2');
  expect([state.live, state.rollout]).toEqual([1, null]);
});

test('each version shows how phones responded to it', async () => {
  const { server, state } = fakeServer();
  await server.publish(examples.diwali, null, 100);
  state.versions[0]!.results = { phones: 120, tapped: 30, added: 6 };
  render(<App server={server} />);
  expect(await screen.findByText('120 phones, 25% tapped, 5% added to bag')).toBeTruthy();
  state.versions[0]!.results = { phones: 1, tapped: 1, added: 0 };
  await userEvent.click(await button('Refresh'));
  expect(await screen.findByText('1 phone, 100% tapped, 0% added to bag')).toBeTruthy();
});
