import { bundledProducts, type Layout, type ThemeName } from '@crumbs/blocks';
import christmas from '@crumbs/blocks/examples/christmas.json';
import diwali from '@crumbs/blocks/examples/diwali.json';
import everyday from '@crumbs/blocks/examples/everyday.json';
import { pickLayout } from './pickLayout';

const files: Record<ThemeName, unknown> = { everyday, diwali, christmas };

export const productsById = Object.fromEntries(bundledProducts.map((p) => [p.id, p]));

/** The last fallback, so it must never fail. A throw here means we shipped a broken file. */
export function getBundledLayout(name: ThemeName): Layout {
  const result = pickLayout([files[name]], productsById);
  if (!result) throw new Error(`Bundled layout "${name}" is not usable`);
  if (result.skipped.length > 0) console.warn(`Skipped blocks in "${name}"`, result.skipped);
  return result.layout;
}
