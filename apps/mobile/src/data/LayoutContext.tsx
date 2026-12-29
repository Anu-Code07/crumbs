import {
  themeNames,
  ThemeProvider,
  useLiveLayout,
  type Layout,
  type Skipped,
} from '@crumbs/blocks';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { bundledFiles, getBundledLayout } from './bundled';
import { host } from './host';
import { layoutCache, layoutSource, recordEvent } from './supabase';
import { useTracker, type Track } from './useTracker';

type CurrentLayout = {
  layout: Layout;
  /** Blocks this app had to drop from it. */
  skipped: readonly Skipped[];
  /** Home reports whether it is on screen and scrolled to the top, when a change is welcome. */
  setSettled(settled: boolean): void;
  /** Counts something people did with the version on screen. */
  track: Track;
  /** Development only: steps through the bundled layouts. Undefined in release builds. */
  showNext: (() => void) | undefined;
};

const LayoutContext = createContext<CurrentLayout | null>(null);

export function LayoutProvider({ children }: { children: ReactNode }) {
  const { layout, skipped, versionId, trialId, setSettled, preview } = useLiveLayout({
    source: layoutSource,
    cache: layoutCache,
    bundled: bundledFiles[themeNames[0]],
    host,
  });
  const track = useTracker(versionId, trialId, recordEvent);
  const current = useMemo<CurrentLayout>(() => {
    const next = themeNames[(themeNames.indexOf(layout.theme) + 1) % themeNames.length];
    return {
      layout,
      skipped,
      setSettled,
      track,
      showNext: __DEV__ && next ? () => preview(getBundledLayout(next)) : undefined,
    };
  }, [layout, skipped, setSettled, track, preview]);
  return (
    <LayoutContext.Provider value={current}>
      <ThemeProvider name={layout.theme}>{children}</ThemeProvider>
    </LayoutContext.Provider>
  );
}

export function useCurrentLayout(): CurrentLayout {
  const current = useContext(LayoutContext);
  if (!current) throw new Error('useCurrentLayout needs a LayoutProvider above it');
  return current;
}
