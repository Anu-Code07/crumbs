import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Decorative } from '../art/Decorative';
import { ProductArt } from '../art/ProductArt';
import type { BlockProps } from '../host';
import { findProduct, formatPrice } from '../products';
import { useSurface } from '../Surface';
import { layout, type } from '../theme';

/** The layout names a product. Its name, picture and price come from the app's live data. */
export function ProductPiece({ block, host }: BlockProps<'product'>) {
  const { color, ink, muted } = useSurface();
  const product = findProduct(host.products, block.productId);
  if (!product) return null;

  const price = formatPrice(product.salePricePaise ?? product.pricePaise);
  const oldPrice = product.salePricePaise === null ? null : formatPrice(product.pricePaise);
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${product.name}, ${price}${oldPrice ? `, was ${oldPrice}` : ''}`}
      onPress={() => host.onNavigate(`/product/${product.id}`, block.id)}
      style={styles.row}
    >
      <Decorative>
        <ProductArt name={product.art} stage={color} width={72} />
      </Decorative>
      <View style={styles.words}>
        <Text maxFontSizeMultiplier={1.7} style={[type.itemName, { color: ink }]}>
          {product.name}
        </Text>
        <Text maxFontSizeMultiplier={1.7} style={[type.body, { color: muted }]}>
          {price}
          {oldPrice && ' '}
          {oldPrice && <Text style={styles.old}>{oldPrice}</Text>}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: layout.touch },
  words: { flexShrink: 1 },
  old: { fontSize: 14, textDecorationLine: 'line-through' },
});
