import { countdownParts } from '../countdown';

const end = '2027-10-29T23:59:00+05:30';
const before = (h: number, m: number, s: number) =>
  Date.parse(end) - ((h * 60 + m) * 60 + s) * 1000;

test('shows hours, minutes and seconds', () => {
  expect(countdownParts(end, before(8, 42, 15))).toEqual({
    tiles: ['08', '42', '15'],
    label: '8 hours 42 minutes 15 seconds',
    done: false,
  });
});

test('stays in hours up to 99:59:59', () => {
  expect(countdownParts(end, before(99, 59, 59)).tiles).toEqual(['99', '59', '59']);
});

test('switches to days from 100 hours', () => {
  expect(countdownParts(end, before(100, 0, 0))).toEqual({
    tiles: ['4d', '04h', '00m'],
    label: '4 days 4 hours 0 minutes',
    done: false,
  });
});

test('uses singular units', () => {
  expect(countdownParts(end, before(1, 1, 1)).label).toBe('1 hour 1 minute 1 second');
});

test.each([
  ['at the end', 0],
  ['after the end', 60_000],
])('stops at zero %s', (_name, late) => {
  const parts = countdownParts(end, Date.parse(end) + late);
  expect(parts.tiles).toEqual(['00', '00', '00']);
  expect(parts.done).toBe(true);
});
