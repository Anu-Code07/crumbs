import { fonts, radius, useTheme } from '@crumbs/blocks';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet, Text } from 'react-native';
import { useBag } from '../bag/BagContext';
import { useCurrentLayout } from '../data/LayoutContext';

const ADDED_MS = 2000;

export function AddToBagButton({ productId }: { productId: string }) {
  const theme = useTheme();
  const { count, add } = useBag();
  const { track } = useCurrentLayout();
  // Counts taps rather than storing true, so each tap restarts the wait.
  const [taps, setTaps] = useState(0);

  useEffect(() => {
    if (taps === 0) return;
    const timer = setTimeout(() => setTaps(0), ADDED_MS);
    return () => clearTimeout(timer);
  }, [taps]);

  const press = () => {
    const total = count + 1;
    add(productId);
    track('add_to_bag');
    setTaps((n) => n + 1);
    AccessibilityInfo.announceForAccessibility(
      `Added to bag, ${total} ${total === 1 ? 'item' : 'items'}`,
    );
  };

  return (
    <Pressable
      accessibilityRole="button"
      onPress={press}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: theme.ink, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      <Text style={[styles.label, { color: theme.card }]}>{taps > 0 ? 'Added' : 'Add to bag'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 60,
    padding: 12,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { fontFamily: fonts.bold, fontSize: 18 },
});
