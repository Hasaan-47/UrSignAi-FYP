/**
 * UrSignAI app-wide design tokens (legacy names). Values come from
 * constants/theme.ts so both token sets stay in sync.
 */
import { Palette, Theme } from './theme';

export const AppColors = {
  background: Theme.background,
  surface: Theme.surface,
  surfaceElevated: Theme.surface,
  surfaceMuted: Theme.surfaceAlt,
  surfaceGlass: 'rgba(255, 255, 255, 0.94)',
  surfaceHighlight: Theme.primaryLight,
  border: Theme.border,
  borderLight: Palette.slate100,
  borderActive: Theme.primary,

  primary: Theme.primary,
  primaryDark: Theme.primaryDark,
  primaryVibrant: Theme.accentMint,
  primaryLight: Theme.primaryLight,

  accent: Theme.accentAmber,
  accentLight: Palette.amber100,
  accentDark: Theme.accentAmber,

  cyan: '#0F766E',
  secondary: Theme.primary,
  orange: Theme.accentAmber,
  purple: Theme.indigo,
  purpleLight: Theme.indigoLight,
  blue: Theme.indigo,
  blueLight: Theme.indigoLight,
  danger: Theme.danger,
  dangerLight: Palette.red100,

  textPrimary: Theme.textPrimary,
  textSecondary: Theme.textSecondary,
  textMuted: Theme.textMuted,
  textOnPrimary: '#FFFFFF',
};

export const Shadow = {
  ...Theme.cardShadow,
  // Backwards-compatibility aliases for components reading raw values
  color: '#0F172A',
  radius: 3,
  offset: { width: 0, height: 1 },
};

export const Spacing = {
  xs: 6,
  sm: 12,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const Radius = {
  xs: 8,
  sm: 12,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
};

export const FontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  md: 18,
  lg: 22,
  xl: 28,
  xxl: 34,
};
