import christmas from '../examples/christmas.json';
import diwali from '../examples/diwali.json';
import everyday from '../examples/everyday.json';
import { parseLayout } from '../schema';

// The SDK tests cover parsing in general. These cover what Crumbs itself allows.
const good = (json: unknown) => {
  const result = parseLayout(json);
  if (!result.ok) throw new Error(result.reason);
  return result;
};

const text = (id: string) => ({ id, type: 'text', body: 'Baked this morning.' });
const layoutOf = (...top: unknown[]) => ({ schemaVersion: 1, theme: 'everyday', slots: { top } });
const bannerTo = (href: string) => ({
  id: 'hero',
  type: 'banner',
  headline: 'Hello',
  art: 'doughnut',
  cta: { label: 'Go', href },
});

test.each([
  ['everyday', everyday],
  ['diwali', diwali],
  ['christmas', christmas],
])('accepts the whole %s example', (theme, json) => {
  const result = good(json);
  expect(result.layout).toEqual({ theme, slots: json.slots });
  expect(result.skipped).toEqual([]);
});

test('skips a block type this app does not know and keeps the rest', () => {
  const result = good(layoutOf({ id: 'x', type: 'video' }, text('ok')));
  expect(result.skipped).toMatchObject([{ slot: 'top', path: [0], id: 'x', reason: 'unknown-type' }]);
  expect(result.layout.slots.top.map((b) => b.id)).toEqual(['ok']);
});

test('rejects a layout written for a newer app', () => {
  expect(parseLayout({ ...layoutOf(text('a')), schemaVersion: 2 })).toMatchObject({
    ok: false,
    reason: 'newer-version',
  });
});

test('falls back to everyday for a theme this app does not know', () => {
  expect(good({ ...layoutOf(text('a')), theme: 'holi' }).layout.theme).toBe('everyday');
});

test.each(['https://evil.example', '/admin', 'javascript:alert(1)', '/sale', '/product/'])(
  'rejects a link outside the allowlist: %s',
  (href) => {
    const result = good(layoutOf(bannerTo(href), text('ok')));
    expect(result.skipped).toMatchObject([{ slot: 'top', path: [0], id: 'hero', reason: 'invalid' }]);
  },
);
