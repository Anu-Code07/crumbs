import type { Layout } from '@crumbs/blocks/schema';
import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { App } from './App';
import type { Server, Version } from './server';
import { examples } from './examples';
import { STORAGE_KEY, toDocument } from './storage';

function fakeServer({ signedIn = true } = {}) {
  const state = { versions: [] as Version[], live: 0, fail: '' };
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
    load: async () => ({ versions: [...state.versions], liveNumber: state.live || null }),
    publish: async (layout: Layout, expected) => {
      check();
      if (expected !== (state.live || null)) throw new Error('Someone else published');
      const number = state.versions.length + 1;
      // Postgres stores jsonb with its own key order, so send one back.
      const { slots, theme, schemaVersion } = toDocument(layout);
      state.versions.unshift({
        number,
        layout: { theme, slots, schemaVersion },
        createdAt: '2026-12-29T10:00:00Z',
      });
      state.live = number;
    },
    rollBack: async (number) => {
      check();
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
  await server.publish(examples.diwali, null);
  render(<App server={server} />);
  expect(await screen.findByText('Live on phones')).toBeTruthy();
  expect((await button('Diwali')).getAttribute('aria-pressed')).toBe('true');
  // Nothing was edited, so nothing is kept that could go stale.
  expect(localStorage.length).toBe(0);
});

test('a draft in progress is kept, and any version can be opened instead', async () => {
  const { server } = fakeServer();
  await server.publish(examples.diwali, null);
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
  await server.publish(examples.christmas, null);
  await userEvent.click(await button('Publish'));
  expect((await screen.findByRole('alert')).textContent).toContain('Someone else published');
  expect(state.live).toBe(1);
  // It shows the version that got in the way, so it can be opened or replaced on purpose.
  expect(await button('Edit version 1')).toBeTruthy();
});
