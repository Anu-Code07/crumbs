import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Decorative } from '../art/Decorative';
import { ProductArt } from '../art/ProductArt';
import { formatPrice, type Product } from '../products';
import { layout, radius, type } from '../theme';
import { useTheme } from '../ThemeContext';

type Props = { products: Product[]; onNavigate(href: string): void };

/** Two columns. Also used by the app's category and sale screens. */
export function ProductGrid({ products, onNavigate }: Props) {
  const rows: Product[][] = [];
  for (let i = 0; i < products.length; i += 2) rows.push(products.slice(i, i + 2));

  return (
    <View style={styles.rows}>
      {rows.map((row, index) => (
        <View key={index} style={styles.row}>
          {row.map((product, column) => (
            <ProductCard
              key={column}
              product={product}
              warm={column === 0}
              onPress={() => onNavigate(`/product/${product.id}`)}
            />
          ))}
          {row.length === 1 && <View style={styles.cell} />}
        </View>
      ))}
    </View>
  );
}

type CardProps = { product: Product; warm: boolean; onPress(): void };

function ProductCard({ product, warm, onPress }: CardProps) {
  const theme = useTheme();
  const stage = warm ? theme.stageWarm : theme.stageCool;
  const floor = warm ? theme.floorWarm : theme.floorCool;
  const price = formatPrice(product.salePricePaise ?? product.pricePaise);
  const oldPrice = product.salePricePaise === null ? null : formatPrice(product.pricePaise);

  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${product.name}, ${price}${oldPrice ? `, was ${oldPrice}` : ''}`}
      onPress={onPress}
      style={styles.cell}
    >
      <Decorative style={[styles.stage, { backgroundColor: stage }]}>
        <View style={[styles.floor, { backgroundColor: floor }]} />
        {/* The View matters on the web, where a bare SVG would sit behind the floor. */}
        <View>
          <ProductArt name={product.art} stage={stage} />
        </View>
      </Decorative>
      <Text maxFontSizeMultiplier={1.7} style={[type.itemName, { color: theme.ink }]}>{product.name}</Text>
      <View style={styles.prices}>
        <Text maxFontSizeMultiplier={1.7} style={[type.body, { color: theme.muted }]}>{price}</Text>
        {oldPrice && <Text maxFontSizeMultiplier={1.7} style={[type.body, styles.oldPrice, { color: theme.muted }]}>{oldPrice}</Text>}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  rows: { gap: layout.blockGap },
  row: { flexDirection: 'row', gap: layout.gridGap },
  cell: { flex: 1, gap: 3 },
  stage: {
    height: 150,
    borderRadius: radius.card,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginBottom: 7,
  },
  floor: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 32 },
  prices: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 5 },
  oldPrice: { fontSize: 14, textDecorationLine: 'line-through' },
});
