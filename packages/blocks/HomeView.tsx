import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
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
  onBlockError?: (blockId: string, error: Error) => void;
};

const THEME_FADE_MS = 400;

/** Home: React code with two slots the server fills. The dashboard preview shows this same view. */
export function HomeView({ layout, host, onBlockError, ...rest }: Props) {
  return (
    <ThemeProvider name={layout.theme}>
      <CrumbsProvider layout={layout} host={host} {...(onBlockError && { onBlockError })}>
        <HomeScroll {...rest} />
      </CrumbsProvider>
    </ThemeProvider>
  );
}

function HomeScroll({
  header,
  middle,
  topInset = 0,
}: Pick<Props, 'header' | 'middle' | 'topInset'>) {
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
