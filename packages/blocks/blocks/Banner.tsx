import { Pressable, StyleSheet, Text, View } from 'react-native';
import { BannerArt } from '../art/BannerArt';
import { Decorative } from '../art/Decorative';
import type { BlockProps } from '../host';
import { onAccent, radius, type } from '../theme';
import { useTheme } from '../ThemeContext';

export function Banner({ block, host }: BlockProps<'banner'>) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={`${block.headline}. ${block.cta.label}`}
      onPress={() => host.onNavigate(block.cta.href, block.id)}
      style={[styles.card, { backgroundColor: theme.hero }]}
    >
      <Decorative style={styles.art}>
        <BannerArt name={block.art} />
      </Decorative>
      {/* Capped: "Gingerbread" breaks mid-word in this column from about 1.18. */}
      <Text
        maxFontSizeMultiplier={1.15}
        style={[type.banner, styles.headline, { color: theme.heroInk }]}
      >
        {block.headline}
      </Text>
      <View style={styles.cta}>
        <Text maxFontSizeMultiplier={1.6} style={styles.ctaLabel}>
          {block.cta.label}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 248,
    borderRadius: radius.banner,
    overflow: 'hidden',
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 22,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 16,
  },
  art: { position: 'absolute', right: 0, bottom: 0 },
  headline: { width: 184 },
  cta: {
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
  },
  ctaLabel: { ...type.body, fontFamily: type.itemName.fontFamily, color: onAccent },
});
