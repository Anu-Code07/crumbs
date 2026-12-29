import { createContext, useContext, type ReactNode } from 'react';
import type { ThemeName } from './schema';
import { themes, type Theme } from './theme';

const ThemeContext = createContext<Theme>(themes.everyday);

export function ThemeProvider({ name, children }: { name: ThemeName; children: ReactNode }) {
  return <ThemeContext.Provider value={themes[name]}>{children}</ThemeContext.Provider>;
}

export const useTheme = () => useContext(ThemeContext);
