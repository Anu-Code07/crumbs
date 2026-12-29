import { StyleSheet, Text, View } from 'react-native';
import { CategoryIcon } from '../art/CategoryIcon';
import type { BlockProps } from '../host';
import { radius, type } from '../theme';
import { useTheme } from '../ThemeContext';

export function TextCard({ block }: BlockProps<'text'>) {
  const theme = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: theme.card }]}>
      <CategoryIcon name="cakes" width={64} />
      <Text maxFontSizeMultiplier={2.2} style={[type.statement, styles.body, { color: theme.ink }]}>{block.body}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderRadius: radius.card,
  },
  body: { flex: 1 },
});
