/**
 * Design tokens for the Dynamic UI Canvas application.
 *
 * All visual constants — colors, typography, spacing, shadows, borders —
 * live here so every component draws from a single source of truth.
 *
 * Light theme only; dark theme is a future enhancement.
 */
import type { CSSProperties } from 'react';

// ============================================================================
// Colors
// ============================================================================

export const colors = {
  // Brand / Primary
  primary: '#1565c0',
  primaryLight: '#e3f2fd',
  primaryDark: '#0d47a1',

  // Semantic
  success: '#2e7d32',
  successLight: '#e8f5e9',
  successDark: '#1b5e20',

  warning: '#e65100',
  warningLight: '#fff3e0',
  warningDark: '#bf360c',

  error: '#c62828',
  errorLight: '#ffebee',
  errorDark: '#b71c1c',

  info: '#0277bd',
  infoLight: '#e1f5fe',
  infoDark: '#01579b',

  secondary: '#6a1b9a',
  secondaryLight: '#f3e5f5',
  secondaryDark: '#4a148c',

  // Neutrals — chosen for WCAG AA compliance on white (#fff)
  // text.primary   #1a1a1a on #fff = 17.4:1
  // text.secondary #525252 on #fff =  7.2:1
  // text.tertiary  #6b6b6b on #fff =  5.0:1 (AA for normal text)
  // text.disabled  #8a8a8a on #fff =  3.5:1 (AA for large text only — used for disabled/placeholder)
  text: {
    primary: '#1a1a1a',
    secondary: '#525252',
    tertiary: '#6b6b6b',
    disabled: '#8a8a8a',
    inverse: '#ffffff',
  },

  // Backgrounds
  bg: {
    primary: '#ffffff',
    secondary: '#f7f7f8',
    tertiary: '#eeeff1',
    hover: '#f0f0f1',
    active: '#e3f2fd',
    overlay: 'rgba(0, 0, 0, 0.5)',
  },

  // Borders
  border: {
    light: '#e2e3e5',
    default: '#c9cacc',
    strong: '#a0a1a3',
    focus: '#1565c0',
    error: '#c62828',
  },

  // Chart palette (10 accessible colors)
  chart: [
    '#1565c0', '#c62828', '#2e7d32', '#e65100', '#6a1b9a',
    '#0277bd', '#ad1457', '#1b5e20', '#bf360c', '#4a148c',
  ],
} as const;

// ============================================================================
// Typography
// ============================================================================

export const fontFamily = 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

export const fontSize = {
  xs: '11px',
  sm: '12px',
  base: '14px',
  md: '16px',
  lg: '18px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '30px',
  '4xl': '36px',
} as const;

export const fontWeight = {
  normal: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const;

export const lineHeight = {
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.6,
} as const;

// Heading sizes mapped by level (h1–h6)
export const headingSize: Record<number, string> = {
  1: fontSize['3xl'],
  2: fontSize['2xl'],
  3: fontSize.xl,
  4: fontSize.lg,
  5: fontSize.base,
  6: fontSize.sm,
};

// Text variant sizes
export const textVariantSize: Record<string, string> = {
  body1: fontSize.md,
  body2: fontSize.base,
  caption: fontSize.sm,
  overline: fontSize.xs,
};

// ============================================================================
// Spacing
// ============================================================================

export const spacing = {
  0: '0',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
} as const;

// ============================================================================
// Border Radius
// ============================================================================

export const radius = {
  sm: '4px',
  md: '6px',
  lg: '8px',
  xl: '12px',
  full: '9999px',
} as const;

// ============================================================================
// Shadows
// ============================================================================

export const shadow = {
  none: 'none',
  sm: '0 1px 2px rgba(0, 0, 0, 0.06)',
  md: '0 2px 6px rgba(0, 0, 0, 0.1)',
  lg: '0 4px 12px rgba(0, 0, 0, 0.12)',
  xl: '0 8px 24px rgba(0, 0, 0, 0.16)',
  overlay: '0 8px 32px rgba(0, 0, 0, 0.24)',
} as const;

export const elevation: Record<number, string> = {
  0: shadow.none,
  1: shadow.sm,
  2: shadow.md,
  3: shadow.lg,
  4: shadow.xl,
};

// ============================================================================
// Semantic component tokens
// ============================================================================

/** Status variant colors used by alerts, badges, toasts, progress, etc. */
export const statusVariants = {
  info: {
    bg: colors.infoLight,
    border: colors.info,
    text: colors.infoDark,
    icon: '\u2139',
  },
  success: {
    bg: colors.successLight,
    border: colors.success,
    text: colors.successDark,
    icon: '\u2713',
  },
  warning: {
    bg: colors.warningLight,
    border: colors.warning,
    text: colors.warningDark,
    icon: '\u26A0',
  },
  error: {
    bg: colors.errorLight,
    border: colors.error,
    text: colors.errorDark,
    icon: '\u2715',
  },
} as const;

/** Callout variants — extends status with 'note' */
export const calloutVariants = {
  ...statusVariants,
  note: {
    bg: colors.secondaryLight,
    border: colors.secondary,
    text: colors.secondaryDark,
    icon: '\uD83D\uDCDD',
  },
} as const;

/** Badge color map */
export const badgeVariants: Record<string, { bg: string; color: string }> = {
  default: { bg: colors.bg.tertiary, color: colors.text.primary },
  primary: { bg: colors.primary, color: colors.text.inverse },
  secondary: { bg: colors.secondary, color: colors.text.inverse },
  success: { bg: colors.success, color: colors.text.inverse },
  warning: { bg: colors.warning, color: colors.text.inverse },
  error: { bg: colors.error, color: colors.text.inverse },
  info: { bg: colors.info, color: colors.text.inverse },
};

/** Tag color map — lighter backgrounds with accessible text, derived from palette */
export const tagVariants: Record<string, { bg: string; color: string; border: string }> = {
  default: { bg: colors.bg.tertiary, color: colors.text.primary, border: colors.border.default },
  primary: { bg: colors.primaryLight, color: colors.primaryDark, border: colors.primary },
  secondary: { bg: colors.secondaryLight, color: colors.secondaryDark, border: colors.secondary },
  success: { bg: colors.successLight, color: colors.successDark, border: colors.success },
  warning: { bg: colors.warningLight, color: colors.warningDark, border: colors.warning },
  error: { bg: colors.errorLight, color: colors.errorDark, border: colors.error },
  info: { bg: colors.infoLight, color: colors.infoDark, border: colors.info },
};

/** Button variant styles */
export const buttonVariants: Record<string, CSSProperties> = {
  primary: { backgroundColor: colors.primary, color: colors.text.inverse, border: 'none' },
  secondary: { backgroundColor: colors.bg.secondary, color: colors.text.primary, border: `1px solid ${colors.border.default}` },
  outline: { backgroundColor: 'transparent', color: colors.primary, border: `1px solid ${colors.primary}` },
  ghost: { backgroundColor: 'transparent', color: colors.text.primary, border: 'none' },
  danger: { backgroundColor: colors.error, color: colors.text.inverse, border: 'none' },
};

/** Button size styles */
export const buttonSizes: Record<string, CSSProperties> = {
  small: { padding: `${spacing[1]} ${spacing[3]}`, fontSize: fontSize.sm },
  medium: { padding: `${spacing[2]} ${spacing[5]}`, fontSize: fontSize.base },
  large: { padding: `${spacing[3]} ${spacing[6]}`, fontSize: fontSize.md },
};

/** Input base styles */
export const inputBase: CSSProperties = {
  padding: `${spacing[2]} ${spacing[3]}`,
  border: `1px solid ${colors.border.default}`,
  borderRadius: radius.sm,
  fontSize: fontSize.base,
  fontFamily,
  color: colors.text.primary,
  outline: 'none',
  boxSizing: 'border-box',
  width: '100%',
  transition: 'border-color 0.15s',
};

/** Toast variant styles */
export const toastVariants: Record<string, { background: string; borderColor: string; icon: string }> = {
  info: { background: colors.infoLight, borderColor: colors.info, icon: statusVariants.info.icon },
  success: { background: colors.successLight, borderColor: colors.success, icon: statusVariants.success.icon },
  warning: { background: colors.warningLight, borderColor: colors.warning, icon: statusVariants.warning.icon },
  error: { background: colors.errorLight, borderColor: colors.error, icon: statusVariants.error.icon },
};

// ============================================================================
// Connection status colors
// ============================================================================

export const connectionColors: Record<string, { color: string; pulse: boolean }> = {
  connecting: { color: colors.warning, pulse: true },
  connected: { color: colors.success, pulse: false },
  disconnected: { color: colors.error, pulse: false },
  reconnecting: { color: colors.warning, pulse: true },
};

// ============================================================================
// Progress variants
// ============================================================================

export const progressColors: Record<string, string> = {
  default: colors.primary,
  success: colors.success,
  warning: colors.warning,
  error: colors.error,
  info: colors.info,
};

export const progressHeights: Record<string, string> = {
  small: '4px',
  medium: '8px',
  large: '14px',
};

// ============================================================================
// Stat colors
// ============================================================================

export const statColors: Record<string, string> = {
  default: colors.text.primary,
  primary: colors.primary,
  success: colors.success,
  warning: colors.warning,
  error: colors.error,
};

export const trendColors: Record<string, string> = {
  up: colors.success,
  down: colors.error,
  neutral: colors.text.tertiary,
};

export const trendIcons: Record<string, string> = {
  up: '\u25B2',
  down: '\u25BC',
  neutral: '\u2192',
};

// ============================================================================
// Transitions
// ============================================================================

/** Consistent transition durations for all interactive elements. */
export const transition = {
  fast: '0.15s ease',
  normal: '0.2s ease',
} as const;
