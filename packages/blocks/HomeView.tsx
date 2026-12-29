import type { BlockFailure, Skipped } from '@anuraghq/crumbs';
import { useRef, type ReactNode } from 'react';
import { StyleSheet, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, { ReduceMotion, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import type { BlockHost } from './host';
import type { Layout } from './schema';
import { CrumbsProvider, ServerSlot } from './crumbs';
import { layout as spacing } from './theme';
import { ThemeProvider, useTheme } from './ThemeContext';

type Props = {
  layout: Layout;
  host: BlockHost;
  header?: ReactNode;
  /** The app's own content, between the two server slots. */
  middle?: ReactNode;
  /** Space for the status bar. Content scrolls below it, never under it. */
  topInset?: number;
  /** Reports when the user scrolls away from the top, and when they return. */
  onAtTopChange?: (atTop: boolean) => void;
  onBlockError?: (failure: BlockFailure) => void;
  /** Blocks that parsing dropped. Drawn as notes when showProblems is on. */
  skipped?: readonly Skipped[];
  showProblems?: boolean;
};

/** One list for every render, so the default doesn't redraw every block. */
const nothingSkipped: readonly Skipped[] = [];
const THEME_FADE_MS = 400;
/** Close enough to the top that a changing layout won't surprise anyone. */
const AT_TOP = 8;

/** Home: React code with two slots the server fills. The dashboard preview shows this same view. */
export function HomeView({
  layout,
  host,
  onBlockError,
  skipped = nothingSkipped,
  showProblems = false,
  ...rest
}: Props) {
  return (
    <ThemeProvider name={layout.theme}>
      <CrumbsProvider
        layout={layout}
        host={host}
        skipped={skipped}
        showProblems={showProblems}
        {...(onBlockError && { onBlockError })}
      >
        <HomeScroll {...rest} />
      </CrumbsProvider>
    </ThemeProvider>
  );
}

function HomeScroll({
  header,
  middle,
  topInset = 0,
  onAtTopChange,
}: Pick<Props, 'header' | 'middle' | 'topInset' | 'onAtTopChange'>) {
  const { bg } = useTheme();
  const atTop = useRef(true);
  const onScroll = ({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) => {
    const now = nativeEvent.contentOffset.y <= AT_TOP;
    if (now === atTop.current) return;
    atTop.current = now;
    onAtTopChange?.(now);
  };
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
        onScroll={onScroll}
        scrollEventThrottle={32}
      >
        {header}
        <ServerSlot name="top" />
        {middle}
        <ServerSlot name="bottom" />
      </Animated.ScrollView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  // The top padding keeps the bag's badge, which overhangs the header, from being clipped.
  content: {
    paddingTop: 4,
    paddingHorizontal: spacing.screenPadding,
    paddingBottom: spacing.navSpace,
  },
});
