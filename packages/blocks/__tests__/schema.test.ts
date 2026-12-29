import christmas from '../examples/christmas.json';
import diwali from '../examples/diwali.json';
import everyday from '../examples/everyday.json';
import { parseLayout } from '../schema';

const text = (id: string) => ({ id, type: 'text', body: 'Baked this morning.' });
const layoutOf = (...blocks: unknown[]) => ({ schemaVersion: 1, theme: 'everyday', blocks });
const bannerTo = (href: string) => ({
  id: 'hero',
  type: 'banner',
  headline: 'Hello',
  art: 'doughnut',
  cta: { label: 'Go', href },
});

describe('parseLayout', () => {
  test.each([
    ['everyday', everyday],
    ['diwali', diwali],
    ['christmas', christmas],
  ])('accepts the whole %s example', (theme, json) => {
    const result = parseLayout(json);
    expect(result?.layout.theme).toBe(theme);
    expect(result?.layout.blocks).toHaveLength(json.blocks.length);
    expect(result?.skipped).toEqual([]);
  });

  test('skips a block type this app does not know and keeps the rest', () => {
    const result = parseLayout(layoutOf({ id: 'x', type: 'video' }, text('ok')));
    expect(result?.skipped).toEqual([{ index: 0, id: 'x', reason: 'unknown-type' }]);
    expect(result?.layout.blocks.map((b) => b.id)).toEqual(['ok']);
  });

  test('skips a known block with missing fields', () => {
    const broken = { id: 'hero', type: 'banner', headline: 'Hi', art: 'doughnut' };
    const result = parseLayout(layoutOf(text('ok'), broken));
    expect(result?.skipped).toEqual([{ index: 1, id: 'hero', reason: 'invalid' }]);
  });

  test('skips something that is not a block at all, without inventing an id', () => {
    const result = parseLayout(layoutOf(null, text('ok')));
    expect(result?.skipped).toEqual([{ index: 0, reason: 'invalid' }]);
  });

  test('keeps the first of two blocks sharing an id', () => {
    const result = parseLayout(layoutOf(text('a'), { ...text('a'), body: 'Second' }));
    expect(result?.layout.blocks).toEqual([text('a')]);
    expect(result?.skipped).toEqual([{ index: 1, id: 'a', reason: 'duplicate-id' }]);
  });

  test.each([
    ['null', null],
    ['a string', 'nope'],
    ['no blocks', layoutOf()],
    ['only bad blocks', layoutOf({ type: 'video' }, null)],
  ])('returns null for %s', (_name, input) => {
    expect(parseLayout(input)).toBeNull();
  });

  test('rejects a layout written for a newer app', () => {
    expect(parseLayout({ ...layoutOf(text('a')), schemaVersion: 2 })).toBeNull();
  });

  test('falls back to everyday for a theme this app does not know', () => {
    const result = parseLayout({ ...layoutOf(text('a')), theme: 'holi' });
    expect(result?.layout.theme).toBe('everyday');
  });

  test.each(['https://evil.example', '/admin', 'javascript:alert(1)', '/sale', '/product/'])(
    'rejects a link outside the allowlist: %s',
    (href) => {
      const result = parseLayout(layoutOf(bannerTo(href), text('ok')));
      expect(result?.skipped).toEqual([{ index: 0, id: 'hero', reason: 'invalid' }]);
    },
  );
});
