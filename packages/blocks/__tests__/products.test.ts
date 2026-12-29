import christmas from '../examples/christmas.json';
import diwali from '../examples/diwali.json';
import everyday from '../examples/everyday.json';
import { bundledProducts, formatPrice } from '../products';

test.each([
  [12000, '₹120'],
  [120000, '₹1,200'],
  [12345600, '₹1,23,456'],
  [12050, '₹120.50'],
  [0, '₹0'],
])('formats %i paise as %s', (paise, expected) => {
  expect(formatPrice(paise)).toBe(expected);
});

test('every product the examples ask for is bundled', () => {
  const known = new Set(bundledProducts.map((p) => p.id));
  const asked = [everyday, diwali, christmas].flatMap((layout) =>
    Object.values(layout.slots)
      .flat()
      .flatMap((block) => ('productIds' in block ? (block.productIds ?? []) : [])),
  );
  expect(asked).toHaveLength(6);
  expect(asked.filter((id) => !known.has(id))).toEqual([]);
});
