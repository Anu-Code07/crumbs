import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CategoryIcon, type CategoryName } from '../art/CategoryIcon';
import type { BlockProps } from '../host';
import { fonts, radius } from '../theme';
import { useTheme } from '../ThemeContext';

const labels: Record<CategoryName, string> = { cakes: 'Cakes', boxes: 'Boxes', cookies: 'Cookies' };
const FIT = 3;

export function Carousel({ block, host }: BlockProps<'carousel'>) {
  const theme = useTheme();
  const scrolls = block.categories.length > FIT;

  // The schema allows repeats, so the name alone isn't a safe key.
  const cards = block.categories.map((name, index) => (
    <Pressable
      key={`${name}-${index}`}
      accessibilityRole="link"
      accessibilityLabel={labels[name]}
      onPress={() => host.onNavigate(`/category/${name}`, block.id)}
      style={[styles.card, scrolls ? styles.fixed : styles.shared, { backgroundColor: theme.card }]}
    >
      <CategoryIcon name={name} />
      <Text maxFontSizeMultiplier={1.3} style={[styles.label, { color: theme.ink }]}>
        {labels[name]}
      </Text>
    </Pressable>
  ));

  if (!scrolls) return <View style={styles.row}>{cards}</View>;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {cards}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 10 },
  card: {
    minHeight: 116,
    borderRadius: radius.bar,
    padding: 14,
    justifyContent: 'space-between',
    gap: 6,
  },
  shared: { flex: 1 },
  fixed: { width: 110 },
  label: { fontFamily: fonts.bold, fontSize: 16 },
});
