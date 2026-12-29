import { findProduct, formatPrice, layout, radius, type, useTheme } from '@crumbs/blocks';
import { StyleSheet, Text, View } from 'react-native';
import { productsById } from '../data/products';
import { useBag } from './BagContext';

/** Plain React between two server slots: it shows live app state, which a layout can't know. */
export function BagStrip() {
  const theme = useTheme();
  const { count, productIds } = useBag();
  if (count === 0) return null;

  const total = productIds.reduce((sum, id) => {
    const product = findProduct(productsById, id);
    return sum + (product?.salePricePaise ?? product?.pricePaise ?? 0);
  }, 0);
  const words = `${count} ${count === 1 ? 'dessert' : 'desserts'} in your bag`;

  return (
    <View
      testID="bag-strip"
      accessible
      accessibilityLabel={`${words}, ${formatPrice(total)}`}
      style={[styles.strip, { backgroundColor: theme.card }]}
    >
      <Text style={[type.itemName, styles.words, { color: theme.ink }]}>{words}</Text>
      <Text style={[type.itemName, { color: theme.ink }]}>{formatPrice(total)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  strip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    columnGap: 12,
    minHeight: 56,
    marginBottom: layout.blockGap,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: radius.bar,
  },
  words: { flexShrink: 1 },
});
