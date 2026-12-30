export const theme = {
  colors: {
    bg: '#050814',
    surface: '#0a0f24',
    surfaceElevated: '#111936',
    primary: '#00d4ff',
    primarySoft: 'rgba(0, 212, 255, 0.14)',
    border: '#1b2a52',
    borderActive: 'rgba(0, 212, 255, 0.55)',
    text: '#e8f1ff',
    textSecondary: '#8aa0c8',
    textMuted: '#526488',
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
  },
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
