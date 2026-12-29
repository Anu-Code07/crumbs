import { createContext, useContext } from 'react';
import { onAccent } from './theme';
import { useTheme } from './ThemeContext';

/** What a block is sitting on, so its text can stay readable there. */
type Surface = { color: string; ink: string; muted: string };

const SurfaceContext = createContext<Surface | null>(null);
export const SurfaceProvider = SurfaceContext.Provider;

/** Outside any group, a block sits on the page itself. */
export function useSurface(): Surface {
  const theme = useTheme();
  return useContext(SurfaceContext) ?? { color: theme.bg, ink: theme.ink, muted: theme.muted };
}

export function useSurfaceFor(background: 'none' | 'card' | 'accent' | 'hero'): Surface {
  const theme = useTheme();
  const around = useSurface();
  switch (background) {
    case 'none':
      return around;
    case 'card':
      return { color: theme.card, ink: theme.ink, muted: theme.muted };
    case 'accent':
      return { color: theme.accent, ink: onAccent, muted: onAccent };
    case 'hero':
      return { color: theme.hero, ink: theme.heroInk, muted: theme.heroInk };
  }
}
