import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { Decorative } from '../art/Decorative';
import type { BlockProps } from '../host';
import { fonts, onAccent, radius } from '../theme';
import { useTheme } from '../ThemeContext';

const COPIED_MS = 2000;

export function Coupon({ block, host }: BlockProps<'coupon'>) {
  const theme = useTheme();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_MS);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = () => {
    host.onCopyCode(block.code);
    setCopied(true);
  };

  return (
    <View style={[styles.ticket, { backgroundColor: theme.accent }]}>
      <View style={styles.words}>
        <Text maxFontSizeMultiplier={1.6} style={styles.title}>{block.title}</Text>
        {block.detail !== '' && <Text maxFontSizeMultiplier={1.6} style={styles.detail}>{block.detail}</Text>}
      </View>
      <Decorative style={styles.perforation}>
        {/* Absolute, so the line follows the ticket's height instead of setting it. */}
        <Svg style={StyleSheet.absoluteFill}>
          <Line x1={10} x2={10} y1={14} y2="100%" stroke={onAccent} strokeWidth={2} strokeDasharray="6 5" />
        </Svg>
        <View style={[styles.notch, styles.top, { backgroundColor: theme.bg }]} />
        <View style={[styles.notch, styles.bottom, { backgroundColor: theme.bg }]} />
      </Decorative>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={copied ? 'Copied' : `Copy code ${block.code}`}
        accessibilityLiveRegion="polite"
        onPress={copy}
        style={styles.code}
      >
        <Text maxFontSizeMultiplier={1.4} style={styles.codeLabel}>
          {copied ? 'Copied' : block.code}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  ticket: {
    minHeight: 84,
    borderRadius: radius.bar,
    overflow: 'hidden',
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 16,
  },
  words: { flex: 1, gap: 2, paddingVertical: 14 },
  title: { fontFamily: fonts.extraBold, fontSize: 22, letterSpacing: -0.4, color: onAccent },
  detail: { fontFamily: fonts.medium, fontSize: 15, color: onAccent },
  perforation: { width: 20, alignSelf: 'stretch', alignItems: 'center', marginHorizontal: 12 },
  notch: { position: 'absolute', width: 20, height: 20, borderRadius: 10 },
  top: { top: -10 },
  bottom: { bottom: -10 },
  code: {
    minHeight: 46,
    minWidth: 94,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: onAccent,
  },
  codeLabel: { fontFamily: fonts.bold, fontSize: 16, color: '#FFFFFF' },
});
