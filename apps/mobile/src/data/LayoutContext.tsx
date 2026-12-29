import { themeNames, ThemeProvider, type Layout } from '@crumbs/blocks';
import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import { getBundledLayout } from './bundled';

type CurrentLayout = {
  layout: Layout;
  /** Development only: steps through the bundled layouts. Undefined in release builds. */
  showNext: (() => void) | undefined;
};

const LayoutContext = createContext<CurrentLayout | null>(null);

/** The one place that decides which layout is live. Realtime and the cache plug in here later. */
export function LayoutProvider({ children }: { children: ReactNode }) {
  const [index, setIndex] = useState(0);
  const name = themeNames[index % themeNames.length] ?? 'everyday';
  const current = useMemo<CurrentLayout>(
    () => ({
      layout: getBundledLayout(name),
      showNext: __DEV__ ? () => setIndex((i) => i + 1) : undefined,
    }),
    [name],
  );
  return (
    <LayoutContext.Provider value={current}>
      <ThemeProvider name={current.layout.theme}>{children}</ThemeProvider>
    </LayoutContext.Provider>
  );
}

export function useCurrentLayout(): CurrentLayout {
  const current = useContext(LayoutContext);
  if (!current) throw new Error('useCurrentLayout needs a LayoutProvider above it');
  return current;
}
