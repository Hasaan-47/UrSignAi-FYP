/**
 * UrSignAI design tokens.
 *
 * Palette: deep emerald brand (sign language / growth), indigo for learning & AI,
 * amber for streaks. Every text colour below is ≥ 4.5:1 on `surface` (#FFFFFF)
 * and on `background`; on-colour text (white) is ≥ 4.5:1 on primary/indigo/danger.
 */
export const Palette = {
  emerald50: '#ECFDF5',
  emerald100: '#D1FAE5',
  emerald200: '#A7F3D0',
  emerald600: '#059669',
  emerald700: '#047857',
  emerald800: '#065F46',
  emerald900: '#064E3B',

  indigo50: '#EEF2FF',
  indigo100: '#E0E7FF',
  indigo600: '#4F46E5',
  indigo700: '#4338CA',

  amber50: '#FFFBEB',
  amber100: '#FEF3C7',
  amber700: '#B45309',

  red50: '#FEF2F2',
  red100: '#FEE2E2',
  red600: '#DC2626',

  violet50: '#F5F3FF',
  violet500: '#8B5CF6',
  violet600: '#7C3AED',
  violet700: '#6D28D9',
  blue50: '#EFF6FF',
  blue500: '#3B82F6',
  blue600: '#2563EB',
  blue700: '#1D4ED8',
  rose50: '#FFF1F2',
  rose500: '#F43F5E',
  rose600: '#E11D48',
  teal50: '#F0FDFA',
  teal500: '#14B8A6',
  teal600: '#0D9488',
  orange500: '#F97316',
  amber400: '#FBBF24',
  amber500: '#F59E0B',

  slate50: '#F8FAFC',
  slate100: '#F1F5F9',
  slate200: '#E2E8F0',
  slate300: '#CBD5E1',
  slate500: '#64748B',
  slate600: '#475569',
  slate700: '#334155',
  slate900: '#0F172A',
  slate950: '#0B1120',
};

export const Theme = {
  // Surfaces
  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceAlt: Palette.slate100,
  border: '#E4E8EE',
  borderStrong: Palette.slate300,

  // Brand
  primary: Palette.emerald700,
  primaryDark: Palette.emerald800,
  primaryDeep: Palette.emerald900,
  primaryLight: Palette.emerald50,
  primarySoft: Palette.emerald100,
  accentMint: Palette.emerald600,

  // Learning / AI accent
  indigo: Palette.indigo600,
  indigoLight: Palette.indigo50,

  // Streak / attention
  accentAmber: Palette.amber700,
  accentAmberLight: Palette.amber50,

  // Feedback
  success: Palette.emerald700,
  successLight: Palette.emerald50,
  warning: Palette.amber700,
  warningLight: Palette.amber50,
  danger: Palette.red600,
  dangerLight: Palette.red50,

  // Text
  textPrimary: Palette.slate900,
  textSecondary: Palette.slate600,
  textMuted: Palette.slate500,
  textWhite: '#FFFFFF',

  // Camera / dark surfaces
  camera: Palette.slate950,
  onCamera: '#FFFFFF',
  onCameraMuted: 'rgba(255,255,255,0.72)',
  cameraGlass: 'rgba(15,23,42,0.55)',
  cameraGlassBorder: 'rgba(255,255,255,0.16)',

  // Elevation — one soft, layered shadow used for cards
  cardShadow: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 3,
    elevation: 1,
  },
  raisedShadow: {
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 24,
    elevation: 4,
  },
};

/**
 * Feature colour identities — each feature keeps the same pair everywhere
 * (Home cards, screen headers, primary buttons on that feature).
 * Gradients run top-left → bottom-right. White text is ≥ 3:1 at the lighter
 * stop (fine for bold titles ≥ 17px) and ≥ 4.5:1 at the darker stop, where
 * body copy sits.
 */
export const Feature = {
  voice: { from: '#059669', to: '#065F46', solid: Palette.emerald700, tint: Palette.emerald50 },
  textToSign: { from: '#7C3AED', to: '#5B21B6', solid: Palette.violet600, tint: Palette.violet50 },
  assistant: { from: '#2563EB', to: '#1E40AF', solid: Palette.blue600, tint: Palette.blue50 },
  dictionary: { from: '#EA580C', to: '#9A3412', solid: '#C2410C', tint: '#FFF7ED' },
  practice: { from: '#E11D48', to: '#9F1239', solid: Palette.rose600, tint: Palette.rose50 },
  learn: { from: '#4F46E5', to: '#3730A3', solid: Palette.indigo600, tint: Palette.indigo50 },
};

/** Motion tokens (Apple-style critically damped springs; short ease-out timings). */
export const Motion = {
  stagger: 50,
  enter: 320,
  fast: 180,
  spring: { damping: 18, stiffness: 180, mass: 1 },
};

/** Icon size tokens — use these, never arbitrary numbers. */
export const IconSize = { xs: 14, sm: 16, md: 20, lg: 24, xl: 28 };

export const Colors = {
  light: {
    text: Theme.textPrimary,
    background: Theme.background,
    tint: Theme.primary,
    icon: Theme.textSecondary,
    tabIconDefault: Theme.textMuted,
    tabIconSelected: Theme.primary,
  },
  dark: {
    text: Theme.textPrimary,
    background: Theme.background,
    tint: Theme.primary,
    icon: Theme.textSecondary,
    tabIconDefault: Theme.textMuted,
    tabIconSelected: Theme.primary,
  },
};
