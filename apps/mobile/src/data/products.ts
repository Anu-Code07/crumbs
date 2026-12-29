import { bundledProducts } from '@crumbs/blocks';

export const productsById = Object.fromEntries(bundledProducts.map((p) => [p.id, p]));
