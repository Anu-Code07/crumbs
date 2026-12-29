import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { countdownParts } from '../countdown';
import type { BlockProps } from '../host';
import { radius, type } from '../theme';
import { useTheme } from '../ThemeContext';

export function Countdown({ block }: BlockProps<'countdown'>) {
  const theme = useTheme();
  const [now, setNow] = useState(Date.now);

  // The clock stops at zero. If a new layout moves the end, catch up before drawing.
  const [endsAt, setEndsAt] = useState(block.endsAt);
  if (endsAt !== block.endsAt) {
    setEndsAt(block.endsAt);
    setNow(Date.now());
  }

  const { tiles, label, done } = countdownParts(block.endsAt, now);

  useEffect(() => {
    if (done) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [done]);

  // Refreshed only when the minute changes, so a screen reader isn't fed a new label every second.
  const minutesLeft = Math.floor((Date.parse(block.endsAt) - now) / 60_000);
  const spoken = useMemo(() => label, [block.endsAt, minutesLeft, done]);

  return (
    <View
      accessible
      accessibilityLabel={`${block.label} ${spoken}`}
      style={[styles.card, { backgroundColor: theme.card }]}
    >
      <Text style={[type.itemName, styles.label, { color: theme.ink }]}>{block.label}</Text>
      <View style={styles.tiles}>
        {tiles.map((tile, index) => (
          <View key={index} style={[styles.tile, { backgroundColor: theme.bg }]}>
            <Text maxFontSizeMultiplier={1.4} style={[type.countdown, styles.digits, { color: theme.countdown }]}>
              {tile}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 64,
    borderRadius: radius.bar,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  label: { flexShrink: 1 },
  tiles: { flexDirection: 'row', gap: 6 },
  tile: { minWidth: 46, paddingHorizontal: 6, borderRadius: 12, alignItems: 'center' },
  digits: { fontVariant: ['tabular-nums'] },
});
