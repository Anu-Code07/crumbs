import { findProduct } from '@crumbs/blocks';
import { useLocalSearchParams } from 'expo-router';
import { Message } from '../../src/components/Message';
import { productsById } from '../../src/data/products';
import { goBackToShop } from '../../src/navigation';
import { ProductDetail } from '../../src/product/ProductDetail';

export default function ProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const product = findProduct(productsById, id);
  if (!product) {
    return (
      <Message
        title="We can't find that dessert"
        body="It may have sold out."
        action={{ label: 'Back to shop', onPress: goBackToShop }}
      />
    );
  }
  return <ProductDetail product={product} />;
}
