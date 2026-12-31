import type { HunterRank, ThemeId } from './lib/types';

export interface ThemePalette {
  id: ThemeId;
  name: string;
  subtitle: string;
  badge?: string;
  bg: string;
  surface: string;
  surfaceElevated: string;
  accent: string;
  primary: string;
  textAccent: string;
  glowBorder: string;
  primarySoft: string;
  border: string;
  borderActive: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  warning: string;
  danger: string;
  gold: string;
  ranks: Readonly<Record<HunterRank, string>>;
}

const SHARED_SEMANTIC = {
  text: '#e8f1ff',
  textSecondary: '#94a3b8',
  textMuted: '#64748b',
  success: '#22e58b',
  warning: '#f5b82e',
  danger: '#ff4560',
  gold: '#f4c542',
  ranks: {
    E: '#8aa0c8',
    D: '#22c55e',
    C: '#00d4ff',
    B: '#a855f7',
    A: '#ff4560',
    S: '#f4c542',
  },
} as const;

export const THEMES: Readonly<Record<ThemeId, ThemePalette>> = {
  cian: {
    id: 'cian',
    name: 'Sistema Base',
    subtitle: 'Cazador',
    bg: '#050814',
    surface: '#0a0f24',
    surfaceElevated: '#111936',
    accent: '#00d4ff',
    primary: '#00d4ff',
    textAccent: '#7dd3fc',
    glowBorder: '#00d4ff33',
    primarySoft: '#00d4ff24',
    border: '#1b2a52',
    borderActive: '#00d4ff8c',
    ...SHARED_SEMANTIC,
  },
  violeta: {
    id: 'violeta',
    name: 'Monarca de las Sombras',
    subtitle: 'Sombra',
    bg: '#070412',
    surface: '#120a24',
    surfaceElevated: '#1b1036',
    accent: '#a855f7',
    primary: '#a855f7',
    textAccent: '#e9d5ff',
    glowBorder: '#a855f733',
    primarySoft: '#a855f724',
    border: '#2d1c54',
    borderActive: '#a855f78c',
    ...SHARED_SEMANTIC,
  },
  rojo: {
    id: 'rojo',
    name: 'Portal Carmesí',
    subtitle: 'Red Gate',
    bg: '#110406',
    surface: '#1f0a0e',
    surfaceElevated: '#2d1016',
    accent: '#ff2a4d',
    primary: '#ff2a4d',
    textAccent: '#ff99a8',
    glowBorder: '#ff2a4d33',
    primarySoft: '#ff2a4d24',
    border: '#4a1922',
    borderActive: '#ff2a4d8c',
    ...SHARED_SEMANTIC,
  },
  dorado: {
    id: 'dorado',
    name: 'Soberano Rango S',
    subtitle: 'Corona Dorada',
    badge: 'Rango S',
    bg: '#0b0904',
    surface: '#181308',
    surfaceElevated: '#241d0d',
    accent: '#f59e0b',
    primary: '#f59e0b',
    textAccent: '#fef08a',
    glowBorder: '#f59e0b33',
    primarySoft: '#f59e0b24',
    border: '#3f3012',
    borderActive: '#f59e0b8c',
    ...SHARED_SEMANTIC,
  },
  esmeralda: {
    id: 'esmeralda',
    name: 'Núcleo Tóxico',
    subtitle: 'Veneno',
    bg: '#030f0a',
    surface: '#071c14',
    surfaceElevated: '#0d2b20',
    accent: '#10b981',
    primary: '#10b981',
    textAccent: '#a7f3d0',
    glowBorder: '#10b98133',
    primarySoft: '#10b98124',
    border: '#164534',
    borderActive: '#10b9818c',
    ...SHARED_SEMANTIC,
  },
};

export const THEME_LIST: readonly ThemePalette[] = [
  THEMES.cian,
  THEMES.violeta,
  THEMES.rojo,
  THEMES.dorado,
  THEMES.esmeralda,
] as const;

export const theme = {
  colors: THEMES.cian,
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    xxl: 32,
  },
  radius: {
    sm: 6,
    md: 10,
    lg: 14,
    pill: 999,
  },
  typography: {
    title: {
      fontSize: 24,
      fontWeight: '800' as const,
      letterSpacing: 2.4,
    },
    heading: {
      fontSize: 16,
      fontWeight: '700' as const,
      letterSpacing: 1.2,
    },
    body: {
      fontSize: 14,
      fontWeight: '400' as const,
      lineHeight: 20,
    },
    label: {
      fontSize: 11,
      fontWeight: '700' as const,
      letterSpacing: 1.6,
    },
    mono: {
      fontSize: 12,
      fontWeight: '600' as const,
      letterSpacing: 0.8,
    },
  },
} as const;

export type Theme = typeof theme;
export type { ThemeId };
