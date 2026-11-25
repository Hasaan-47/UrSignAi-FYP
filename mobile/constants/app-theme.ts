/**
 * UrSignAI app-wide design tokens.
 * UrSignAI product theme. Keep these values centralized so every surface
 * feels consistent across the learning, dictionary, and camera journeys.
 */

export const AppColors = {
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F1F5F9',
  surfaceGlass: 'rgba(255, 255, 255, 0.94)',
  surfaceHighlight: '#E6F4EA',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
  borderActive: '#00875A',

  primary: '#00875A',
  primaryDark: '#006B47',
  primaryVibrant: '#00875A',
  primaryLight: '#E6F4EA',

  accent: '#D97706',
  accentLight: '#FEF3C7',
  accentDark: '#B45309',

  cyan: '#0F766E',
  secondary: '#00875A',
  orange: '#D97706',
  purple: '#7C3AED',
  purpleLight: '#F3E8FF',
  blue: '#2563EB',
  blueLight: '#DBEAFE',
  danger: '#DC2626',
  dangerLight: '#FEE2E2',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  textOnPrimary: '#FFFFFF',
};

export const Shadow = {
  shadowColor: '#0F172A',
  shadowOffset: { width: 0, height: 4 },
  shadowOpacity: 0.08,
  shadowRadius: 10,
  elevation: 3,
  // Backwards-compatibility aliases for components reading raw values
  color: '#0F172A',
  radius: 10,
  offset: { width: 0, height: 4 },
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
  lg: 24,
  xl: 32,
  pill: 999,
};

export const FontSize = {
  xs: 12,
  sm: 14,
  base: 16,
  md: 18,
  lg: 22,
  xl: 28,
  xxl: 36,
};