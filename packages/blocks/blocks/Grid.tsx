import type { BlockHost, BlockProps } from '../host';
import { findProduct } from '../products';
import { ProductGrid } from './ProductGrid';

type GridBlock = BlockProps<'grid'>['block'];

// The layout only names products. One may have been removed since it was published.
const findProducts = (block: GridBlock, host: BlockHost) =>
  block.productIds.flatMap((id) => findProduct(host.products, id) ?? []);

export const hasProducts = (block: GridBlock, host: BlockHost) =>
  findProducts(block, host).length > 0;

export function Grid({ block, host }: BlockProps<'grid'>) {
  const products = findProducts(block, host);
  if (products.length === 0) return null;
  return <ProductGrid products={products} onNavigate={host.onNavigate} />;
}
