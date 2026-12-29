import { bundledProducts } from '@crumbs/blocks';
import { useLocalSearchParams } from 'expo-router';
import { ProductList } from '../../src/components/ProductList';

const titleOf = (slug: string) => {
  const words = slug.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
};

export default function CategoryScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  return (
    <ProductList
      title={titleOf(slug)}
      products={bundledProducts.filter((p) => p.category === slug)}
    />
  );
}
