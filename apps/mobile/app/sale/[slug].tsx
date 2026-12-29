import { bundledProducts } from '@crumbs/blocks';
import { ProductList } from '../../src/components/ProductList';

export default function SaleScreen() {
  return (
    <ProductList
      title="On sale"
      products={bundledProducts.filter((p) => p.salePricePaise !== null)}
    />
  );
}
