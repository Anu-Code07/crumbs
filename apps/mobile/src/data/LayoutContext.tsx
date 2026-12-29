import { themeNames, ThemeProvider, type Layout } from '@crumbs/blocks';
import { createContext, useContext, useMemo, type ReactNode } from 'react';
import { getBundledLayout } from './bundled';
import { layoutCache, layoutSource } from './supabase';
import { useLiveLayout } from './useLiveLayout';

type CurrentLayout = {
  layout: Layout;
  /** Home reports whether it is on screen and scrolled to the top, when a change is welcome. */
  setSettled(settled: boolean): void;
  /** Development only: steps through the bundled layouts. Undefined in release builds. */
  showNext: (() => void) | undefined;
};

const LayoutContext = createContext<CurrentLayout | null>(null);

export function LayoutProvider({ children }: { children: ReactNode }) {
  const { layout, setSettled, preview } = useLiveLayout(layoutSource, layoutCache);
  const current = useMemo<CurrentLayout>(() => {
    const next = themeNames[(themeNames.indexOf(layout.theme) + 1) % themeNames.length];
    return {
      layout,
      setSettled,
      showNext: __DEV__ && next ? () => preview(getBundledLayout(next)) : undefined,
    };
  }, [layout, setSettled, preview]);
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
