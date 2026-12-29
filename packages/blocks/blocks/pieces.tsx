import { Pressable, StyleSheet, Text } from 'react-native';
import { Decorative } from '../art/Decorative';
import { ProductArt } from '../art/ProductArt';
import type { BlockProps } from '../host';
import { useSurface } from '../Surface';
import { layout, onAccent, radius, type } from '../theme';

export function Heading({ block }: BlockProps<'heading'>) {
  const { ink } = useSurface();
  return (
    <Text
      accessibilityRole="header"
      maxFontSizeMultiplier={1.6}
      style={[styles.heading, { color: ink }]}
    >
      {block.text}
    </Text>
  );
}

export function Paragraph({ block }: BlockProps<'paragraph'>) {
  const { muted } = useSurface();
  return (
    <Text maxFontSizeMultiplier={2.2} style={[type.body, styles.shrink, { color: muted }]}>
      {block.text}
    </Text>
  );
}

const widths = { s: 72, m: 120, l: 200 };

export function Picture({ block }: BlockProps<'picture'>) {
  const { color } = useSurface();
  return (
    <Decorative>
      <ProductArt name={block.art} stage={color} width={widths[block.size]} />
    </Decorative>
  );
}

export function ButtonPiece({ block, host }: BlockProps<'button'>) {
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityLabel={block.label}
      onPress={() => host.onNavigate(block.href, block.id)}
      style={styles.button}
    >
      <Text maxFontSizeMultiplier={1.6} style={styles.label}>
        {block.label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // In a row, text gives way instead of pushing its neighbours off the edge.
  shrink: { flexShrink: 1 },
  heading: { ...type.countdown, lineHeight: 27, letterSpacing: -0.5, flexShrink: 1 },
  button: {
    alignSelf: 'flex-start',
    minHeight: layout.touch,
    justifyContent: 'center',
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    backgroundColor: '#FFFFFF',
  },
  label: { ...type.itemName, fontSize: 16, color: onAccent },
});
