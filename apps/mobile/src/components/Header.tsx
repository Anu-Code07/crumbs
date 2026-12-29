import { fonts, layout, onAccent, useTheme } from '@crumbs/blocks';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBag } from '../bag/BagContext';
import { Icon } from './Icon';

export function Header({ onTitleLongPress }: { onTitleLongPress: (() => void) | undefined }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { count } = useBag();

  return (
    <View style={[styles.row, { marginTop: insets.top }]}>
      <Text
        accessibilityRole="header"
        maxFontSizeMultiplier={1.6}
        onLongPress={onTitleLongPress}
        suppressHighlighting
        style={[styles.title, { color: theme.ink }]}
      >
        Crumbs
      </Text>
      <View
        accessible
        accessibilityLabel={`Bag, ${count} ${count === 1 ? 'item' : 'items'}`}
        style={[styles.bag, { backgroundColor: theme.card }]}
      >
        <Icon name="bag" color={theme.ink} />
        {count > 0 && (
          <View style={[styles.badge, { backgroundColor: theme.accent }]}>
            <Text allowFontScaling={false} style={styles.count}>
              {count > 99 ? '99+' : count}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.touch,
    marginBottom: layout.blockGap,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: { fontFamily: fonts.extraBold, fontSize: 27, letterSpacing: -0.8 },
  bag: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  badge: {
    position: 'absolute',
    right: -4,
    top: -4,
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { fontFamily: fonts.extraBold, fontSize: 12, color: onAccent },
});
