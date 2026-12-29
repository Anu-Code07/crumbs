import christmas from '@crumbs/blocks/examples/christmas.json';
import diwali from '@crumbs/blocks/examples/diwali.json';
import everyday from '@crumbs/blocks/examples/everyday.json';
import { parseLayout, type Layout, type ThemeName } from '@crumbs/blocks/schema';

function load(name: ThemeName, json: unknown): Layout {
  const result = parseLayout(json);
  if (!result.ok) throw new Error(`Example layout "${name}" is not usable`);
  return result.layout;
}

export const examples: Record<ThemeName, Layout> = {
  everyday: load('everyday', everyday),
  diwali: load('diwali', diwali),
  christmas: load('christmas', christmas),
};
