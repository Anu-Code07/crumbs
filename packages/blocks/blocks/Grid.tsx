import type { BlockProps } from '../host';
import { ProductGrid } from './ProductGrid';

export function Grid({ block, host }: BlockProps<'grid'>) {
  // The layout only names products. One may have been removed since it was published.
  const products = block.productIds.flatMap((id) => host.products[id] ?? []);
  if (products.length === 0) return null;
  return <ProductGrid products={products} onNavigate={host.onNavigate} />;
}
