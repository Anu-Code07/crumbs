import { MAX_DEPTH } from '@anuraghq/crumbs/schema';
import { cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { App } from './App';
import { STORAGE_KEY } from './storage';

beforeEach(() => localStorage.clear());
afterEach(cleanup);

const preview = () => within(screen.getByRole('region', { name: 'Preview' }));
const rows = () => screen.getAllByRole('listitem').map((row) => row.dataset.block);

test('an edit reaches the preview and survives a reload', async () => {
  const { unmount } = render(<App server={null} />);
  await userEvent.click(screen.getByRole('button', { name: 'Edit Banner' }));
  const headline = screen.getByLabelText('Headline');
  await userEvent.clear(headline);
  await userEvent.type(headline, 'Fresh at noon');
  expect(preview().getByText('Fresh at noon')).toBeTruthy();
  unmount();
  render(<App server={null} />);
  expect(preview().getByText('Fresh at noon')).toBeTruthy();
});

test('a value the app would reject shows an error and stays out of the preview', async () => {
  render(<App server={null} />);
  await userEvent.click(screen.getByRole('button', { name: 'Edit Banner' }));
  const headline = screen.getByLabelText('Headline');
  await userEvent.clear(headline);
  expect(headline.getAttribute('aria-invalid')).toBe('true');
  expect(preview().getByText('Doughnuts before noon')).toBeTruthy();
  expect(localStorage.getItem(STORAGE_KEY) ?? '').not.toContain('"headline":""');
});

test('blocks can be added, moved, removed and brought back', async () => {
  render(<App server={null} />);
  const before = rows();
  await userEvent.click(screen.getByRole('button', { name: 'Add Coupon' }));
  expect(rows()).toEqual([...before, 'coupon-1']);
  await userEvent.click(screen.getByRole('button', { name: 'Move Coupon up' }));
  expect(rows().at(-2)).toBe('coupon-1');
  await userEvent.click(screen.getByRole('button', { name: 'Remove Coupon' }));
  expect(rows()).toEqual(before);
  await userEvent.click(screen.getByRole('button', { name: 'Undo' }));
  expect(rows()).toContain('coupon-1');
});

test('a new UI can be built from pieces', async () => {
  render(<App server={null} />);
  await userEvent.click(screen.getByRole('button', { name: 'Add Group' }));
  await userEvent.click(screen.getByRole('button', { name: 'Edit Group' }));
  await userEvent.click(screen.getByRole('button', { name: 'Add Product to Group' }));
  // One is in the product grid already.
  expect(preview().getAllByRole('link', { name: 'Strawberry ring, ₹120' })).toHaveLength(2);
  await userEvent.click(screen.getByRole('button', { name: 'Edit Heading' }));
  await userEvent.clear(screen.getByLabelText('Heading'));
  await userEvent.type(screen.getByLabelText('Heading'), 'Midnight box');
  expect(preview().getByRole('heading', { name: 'Midnight box' })).toBeTruthy();
  await userEvent.click(screen.getByRole('button', { name: 'Remove Heading' }));
  expect(preview().queryByText('Midnight box')).toBeNull();
});

test('groups stop offering pieces at the depth phones can show', async () => {
  const deep = (level: number): object =>
    level === MAX_DEPTH
      ? { id: 'last', type: 'group', direction: 'column', background: 'none', children: [] }
      : { ...deep(MAX_DEPTH), id: `g${level}`, children: [deep(level + 1)] };
  const slots = { top: [deep(1), { id: 'h', type: 'heading', text: 'Hi' }] };
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, theme: 'everyday', slots }));
  render(<App server={null} />);
  for (let i = 1; i <= MAX_DEPTH; i += 1) {
    await userEvent.click(screen.getByRole('button', { name: `Edit Group ${i}` }));
  }
  expect(
    screen.getByRole('button', { name: `Add Heading to Group ${MAX_DEPTH - 1}` }),
  ).toBeTruthy();
  expect(screen.queryByRole('button', { name: `Add Heading to Group ${MAX_DEPTH}` })).toBeNull();
});

test('switching theme keeps the blocks', async () => {
  render(<App server={null} />);
  const before = rows();
  await userEvent.click(screen.getByRole('button', { name: 'Diwali' }));
  expect(screen.getByRole('button', { name: 'Diwali' }).getAttribute('aria-pressed')).toBe('true');
  expect(rows()).toEqual(before);
});

test('a damaged saved draft falls back to the everyday layout', () => {
  localStorage.setItem(STORAGE_KEY, '{"schemaVersion":1,"slots":');
  render(<App server={null} />);
  expect(rows()).toContain('hero');
});
