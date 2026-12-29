import { useEffect, useState } from 'react';
import {
  AccessibilityInfo,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { Decorative } from '../art/Decorative';
import type { BlockProps } from '../host';
import { fonts, onAccent, radius } from '../theme';
import { useTheme } from '../ThemeContext';

const RESULT_MS = 2000;
const CODE_MAX_SCALE = 1.4;
/** Codes wider than this many normal-size letters go below the words. */
const FITS_BESIDE = 9;

type Status = 'idle' | 'copied' | 'failed';

export function Coupon({ block, host }: BlockProps<'coupon'>) {
  const theme = useTheme();
  const { fontScale } = useWindowDimensions();
  const [status, setStatus] = useState<Status>('idle');
  const stacked = block.code.length * Math.min(fontScale, CODE_MAX_SCALE) > FITS_BESIDE;

  useEffect(() => {
    if (status === 'idle') return;
    const timer = setTimeout(() => setStatus('idle'), RESULT_MS);
    return () => clearTimeout(timer);
  }, [status]);

  const copy = async () => {
    const copied = await host.onCopyCode(block.code, block.id).catch(() => false);
    setStatus(copied ? 'copied' : 'failed');
    AccessibilityInfo.announceForAccessibility(copied ? 'Code copied' : 'Code not copied');
  };

  const label = { idle: block.code, copied: 'Copied', failed: 'Not copied' }[status];

  return (
    <View
      testID="coupon"
      style={[
        styles.ticket,
        stacked ? styles.column : styles.row,
        { backgroundColor: theme.accent },
      ]}
    >
      <View style={stacked ? styles.wordsAbove : styles.wordsBeside}>
        <Text maxFontSizeMultiplier={1.6} style={styles.title}>
          {block.title}
        </Text>
        {block.detail !== '' && (
          <Text maxFontSizeMultiplier={1.6} style={styles.detail}>
            {block.detail}
          </Text>
        )}
      </View>
      <Perforation across={stacked} />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={status === 'idle' ? `Copy code ${block.code}` : label}
        onPress={copy}
        style={[styles.code, stacked && styles.codeBelow]}
      >
        <Text maxFontSizeMultiplier={CODE_MAX_SCALE} style={styles.codeLabel}>
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

function Perforation({ across }: { across: boolean }) {
  const { bg } = useTheme();
  const ends = across ? [styles.left, styles.right] : [styles.top, styles.bottom];
  return (
    <Decorative style={across ? styles.tearAcross : styles.tearDown}>
      {/* Absolute, so the line follows the ticket's size instead of setting it. */}
      <Svg style={StyleSheet.absoluteFill}>
        <Line
          x1={across ? 14 : 10}
          y1={across ? 10 : 14}
          x2={across ? '100%' : 10}
          y2={across ? 10 : '100%'}
          stroke={onAccent}
          strokeWidth={2}
          strokeDasharray="6 5"
        />
      </Svg>
      {ends.map((end, index) => (
        <View key={index} style={[styles.notch, end, { backgroundColor: bg }]} />
      ))}
    </Decorative>
  );
}

const styles = StyleSheet.create({
  ticket: { minHeight: 84, borderRadius: radius.bar, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 16 },
  column: { flexDirection: 'column', paddingBottom: 14 },
  wordsBeside: { flex: 1, gap: 2, paddingVertical: 14 },
  wordsAbove: { gap: 2, paddingTop: 14, paddingHorizontal: 20 },
  title: { fontFamily: fonts.extraBold, fontSize: 22, letterSpacing: -0.4, color: onAccent },
  detail: { fontFamily: fonts.medium, fontSize: 15, color: onAccent },
  tearDown: { width: 20, alignSelf: 'stretch', marginHorizontal: 12 },
  tearAcross: { height: 20, marginVertical: 6 },
  notch: { position: 'absolute', width: 20, height: 20, borderRadius: 10 },
  top: { top: -10 },
  bottom: { bottom: -10 },
  left: { left: -10 },
  right: { right: -10 },
  code: {
    minHeight: 46,
    minWidth: 94,
    paddingHorizontal: 18,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: onAccent,
  },
  codeBelow: { marginHorizontal: 16 },
  codeLabel: { fontFamily: fonts.bold, fontSize: 16, color: '#FFFFFF' },
});
