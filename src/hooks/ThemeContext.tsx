import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { ThemeId } from '../lib';
import { THEMES, type ThemePalette } from '../theme';

export interface ThemeContextValue {
  activeThemeId: ThemeId;
  colors: ThemePalette;
  setTheme: (id: ThemeId) => void;
  isUrgent: boolean;
  urgentAccent: string;
}

const DEFAULT_VALUE: ThemeContextValue = {
  activeThemeId: 'cian',
  colors: THEMES.cian,
  setTheme: () => {},
  isUrgent: false,
  urgentAccent: '#ff2a4d',
};

const ThemeContext = createContext<ThemeContextValue>(DEFAULT_VALUE);

interface ThemeProviderProps {
  themeId: ThemeId;
  onChangeTheme: (id: ThemeId) => void;
  isUrgent?: boolean;
  children: ReactNode;
}

export function ThemeProvider({
  themeId,
  onChangeTheme,
  isUrgent = false,
  children,
}: ThemeProviderProps) {
  const value = useMemo<ThemeContextValue>(() => {
    const colors = THEMES[themeId] ?? THEMES.cian;
    return {
      activeThemeId: colors.id,
      colors,
      setTheme: onChangeTheme,
      isUrgent,
      urgentAccent: '#ff2a4d',
    };
  }, [themeId, onChangeTheme, isUrgent]);

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
