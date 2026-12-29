import type { BlockHost, BlockProps } from '../host';
import { findProduct } from '../products';
import { ProductGrid } from './ProductGrid';

type GridBlock = BlockProps<'grid'>['block'];
type Products = BlockHost['products'];

// The layout only names products. One may have been removed since it was published.
const findProducts = (block: GridBlock, products: Products) =>
  block.productIds.flatMap((id) => findProduct(products, id) ?? []);

export const hasProducts = (block: GridBlock, products: Products) =>
  findProducts(block, products).length > 0;

export function Grid({ block, host }: BlockProps<'grid'>) {
  const products = findProducts(block, host.products);
  if (products.length === 0) return null;
  return <ProductGrid products={products} onNavigate={(href) => host.onNavigate(href, block.id)} />;
}
