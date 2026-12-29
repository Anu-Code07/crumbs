import {
  fonts,
  formatPrice,
  onAccent,
  ProductArt,
  radius,
  type,
  useTheme,
  type Product,
} from '@crumbs/blocks';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { AccessibilityInfo, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBag } from '../bag/BagContext';
import { Icon } from '../components/Icon';
import { goBackToShop } from '../navigation';
import { BiteableDoughnut } from './BiteableDoughnut';
import {
  describeDoughnut,
  flavours,
  MAX_BITES,
  nextBites,
  type Bites,
  type Flavour,
} from './doughnut';
import { FlavourPicker } from './FlavourPicker';
import { Stage } from './Stage';

export function ProductDetail({ product }: { product: Product }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { add } = useBag();
  const [flavour, setFlavour] = useState<Flavour>('strawberry');
  const [bites, setBites] = useState<Bites>(0);

  const isDoughnut = product.art === 'doughnut';
  const name = isDoughnut ? `${flavours[flavour].label} ring` : product.name;

  const bite = () => {
    const next = nextBites(bites);
    setBites(next);
    AccessibilityInfo.announceForAccessibility(describeDoughnut(flavour, next));
    // Some phones have no haptics. A bite without a buzz is fine.
    if (next > 0) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
  };

  return (
    <ScrollView
      bounces={false}
      style={{ backgroundColor: theme.hero }}
      contentContainerStyle={styles.content}
    >
      <StatusBar style={theme.heroInk === '#FFFFFF' ? 'light' : 'dark'} />
      <Stage label={isDoughnut ? describeDoughnut(flavour, bites) : product.name}>
        {isDoughnut ? (
          <BiteableDoughnut flavour={flavour} bites={bites} />
        ) : (
          <View style={styles.still}>
            <ProductArt name={product.art} stage={theme.heroSoft} width={320} />
          </View>
        )}
      </Stage>

      <View style={[styles.actions, { top: insets.top + 5 }]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to shop"
          onPress={goBackToShop}
          style={styles.back}
        >
          <Icon name="back" color={onAccent} />
        </Pressable>
        {isDoughnut && (
          <Pressable
            accessibilityRole="button"
            onPress={bite}
            style={[styles.bite, { backgroundColor: theme.accent }]}
          >
            <Text maxFontSizeMultiplier={1.4} style={styles.biteLabel}>
              {bites === MAX_BITES ? 'Fresh one' : 'Take a bite'}
            </Text>
          </Pressable>
        )}
      </View>

      <View
        style={[
          styles.sheet,
          { backgroundColor: theme.card, paddingBottom: Math.max(32, insets.bottom) },
        ]}
      >
        <View style={styles.heading}>
          <Text
            accessibilityRole="header"
            maxFontSizeMultiplier={1.8}
            style={[type.title, styles.name, { color: theme.ink }]}
          >
            {name}
          </Text>
          <View style={styles.prices}>
            <Text style={[styles.price, { color: theme.ink }]}>
              {formatPrice(product.salePricePaise ?? product.pricePaise)}
            </Text>
            {product.salePricePaise !== null && (
              <Text
                accessibilityLabel={`Was ${formatPrice(product.pricePaise)}`}
                style={[type.body, styles.oldPrice, { color: theme.muted }]}
              >
                {formatPrice(product.pricePaise)}
              </Text>
            )}
          </View>
        </View>
        {isDoughnut && (
          <>
            <Text style={[type.body, styles.description, { color: theme.muted }]}>
              Slow-raised dough, fried at dawn and dipped twice. Best eaten the day it arrives.
            </Text>
            <FlavourPicker value={flavour} onChange={setFlavour} />
          </>
        )}
        <Pressable
          accessibilityRole="button"
          onPress={() => add(product.id)}
          style={[styles.add, { backgroundColor: theme.ink }]}
        >
          <Text style={[styles.addLabel, { color: theme.card }]}>Add to bag</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: 'space-between' },
  still: { position: 'absolute', left: 0, right: 0, top: '27%', alignItems: 'center' },
  actions: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  back: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  bite: {
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  biteLabel: { fontFamily: fonts.bold, fontSize: 16, color: onAccent },
  sheet: {
    paddingTop: 28,
    paddingHorizontal: 24,
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    gap: 16,
  },
  heading: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    columnGap: 12,
  },
  name: { flexShrink: 1 },
  prices: { flexDirection: 'row', alignItems: 'baseline', gap: 6 },
  price: { fontFamily: fonts.extraBold, fontSize: 23 },
  oldPrice: { textDecorationLine: 'line-through' },
  description: { fontSize: 17, lineHeight: 25 },
  add: {
    minHeight: 60,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
  },
  addLabel: { fontFamily: fonts.bold, fontSize: 18 },
});
