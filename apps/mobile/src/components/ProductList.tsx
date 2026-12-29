import { layout, ProductGrid, type, useTheme, type Product } from '@crumbs/blocks';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { goBackToShop, openLink } from '../navigation';
import { Icon } from './Icon';

/** Where category and sale links land. */
export function ProductList({ title, products }: { title: string; products: Product[] }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: theme.bg }}
      contentContainerStyle={[
        styles.content,
        { paddingTop: insets.top + 8, paddingBottom: insets.bottom + layout.screenPadding },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back to shop"
        onPress={goBackToShop}
        style={[styles.back, { backgroundColor: theme.card }]}
      >
        <Icon name="back" color={theme.ink} />
      </Pressable>
      <Text accessibilityRole="header" style={[type.title, { color: theme.ink }]}>
        {title}
      </Text>
      {products.length > 0 ? (
        <ProductGrid products={products} onNavigate={openLink} />
      ) : (
        <Text style={[type.body, { color: theme.muted }]}>Nothing here yet</Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, gap: layout.blockGap, paddingHorizontal: layout.screenPadding },
  back: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
