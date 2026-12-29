import type { ReactElement, ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeIn,
  LinearTransition,
  ReduceMotion,
  useAnimatedStyle,
  withTiming,
} from 'react-native-reanimated';
import { BlockBoundary } from './BlockBoundary';
import { Banner } from './blocks/Banner';
import { Carousel } from './blocks/Carousel';
import { Countdown } from './blocks/Countdown';
import { Coupon } from './blocks/Coupon';
import { Grid, hasProducts } from './blocks/Grid';
import { TextCard } from './blocks/TextCard';
import type { BlockHost } from './host';
import type { Block, Layout } from './schema';
import { layout as spacing } from './theme';
import { ThemeProvider, useTheme } from './ThemeContext';

type Props = {
  layout: Layout;
  host: BlockHost;
  header?: ReactNode;
  /** Space for the status bar. Content scrolls below it, never under it. */
  topInset?: number;
  onBlockError?(blockId: string, error: Error): void;
};

const THEME_FADE_MS = 400;
const glide = LinearTransition.duration(THEME_FADE_MS).reduceMotion(ReduceMotion.System);
const appear = FadeIn.duration(THEME_FADE_MS).reduceMotion(ReduceMotion.System);

/** Turns a validated layout into a screen. The app and the dashboard preview both use this. */
export function LayoutRenderer(props: Props) {
  return (
    <ThemeProvider name={props.layout.theme}>
      <Screen {...props} />
    </ThemeProvider>
  );
}

function Screen({ layout, host, header, topInset = 0, onBlockError }: Props) {
  const { bg } = useTheme();
  const background = useAnimatedStyle(() => ({
    backgroundColor: withTiming(bg, {
      duration: THEME_FADE_MS,
      reduceMotion: ReduceMotion.System,
    }),
  }));

  return (
    <Animated.View style={[styles.screen, { paddingTop: topInset }, background]}>
      <Animated.ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {header}
        {layout.blocks.map((block) => (
          <Animated.View key={block.id} layout={glide} entering={appear}>
            <BlockBoundary block={block} onError={onBlockError}>
              <BlockSlot block={block} host={host} />
            </BlockBoundary>
          </Animated.View>
        ))}
      </Animated.ScrollView>
    </Animated.View>
  );
}

/** False when every block would draw nothing, for example a lone grid whose products are all gone. */
export const hasVisibleBlock = (layout: Layout, products: BlockHost['products']) =>
  layout.blocks.some((block) => block.type !== 'grid' || hasProducts(block, products));

/** Owns the space below a block, so a hidden block leaves no gap. */
function BlockSlot({ block, host }: { block: Block; host: BlockHost }) {
  const content = renderBlock(block, host);
  if (content === null) return null;
  return (
    <View testID={`block-${block.id}`} style={styles.slot}>
      {content}
    </View>
  );
}

function renderBlock(block: Block, host: BlockHost): ReactElement | null {
  switch (block.type) {
    case 'banner':
      return <Banner block={block} host={host} />;
    case 'carousel':
      return <Carousel block={block} host={host} />;
    case 'grid':
      return hasProducts(block, host.products) ? <Grid block={block} host={host} /> : null;
    case 'coupon':
      return <Coupon block={block} host={host} />;
    case 'countdown':
      return <Countdown block={block} host={host} />;
    case 'text':
      return <TextCard block={block} host={host} />;
    default:
      // A new type in schema.ts fails the type check here until it is rendered.
      return block satisfies never;
  }
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // The top padding keeps the bag's badge, which overhangs the header, from being clipped.
  content: {
    paddingTop: 4,
    paddingHorizontal: spacing.screenPadding,
    paddingBottom: spacing.navSpace,
  },
  slot: { marginBottom: spacing.blockGap },
});
