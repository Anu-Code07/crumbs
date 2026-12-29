import { hasVisibleBlock, parseLayout, type ParseResult, type Product } from '@crumbs/blocks';

/**
 * Takes the first layout that parses and would show something.
 * Pass them best first: live, then cached, then bundled.
 */
export function pickLayout(
  candidates: unknown[],
  products: Record<string, Product>,
): ParseResult | null {
  for (const candidate of candidates) {
    const result = parseLayout(candidate);
    if (result && hasVisibleBlock(result.layout, products)) return result;
  }
  return null;
}
