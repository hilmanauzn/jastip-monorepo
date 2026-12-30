/**
 * Jastip Design System Tokens v2.1
 * Last Updated: 2026-12-30
 *
 * Theme: Shopping Friendly • Casual • Easy to Use • Not Stiff
 *
 * Warm, inviting, retail-native — feels like a modern POS/shop app
 * Not cold corporate software
 *
 * Accessibility: action/text pairings in `semanticColors` use WCAG AA
 * (>= 4.5:1) palette steps: primary[700], accent[700], success[700],
 * warning[700], muted text slate[500]. Verify with `pnpm harness --only=design`.
 */

// ============================================
// COLOR PALETTE — Warm & Friendly
// ============================================

// Primary: Warm Teal (retail-friendly, not corporate blue)
export const colors = {
  primary: {
    50: '#f0fdfa',
    100: '#ccfbf1',
    200: '#99f6e4',
    300: '#5eead4',
    400: '#2dd4bf',
    500: '#14b8a6',
    600: '#0d9488',  // PRIMARY ACTION — warm teal
    700: '#0f766e',
    800: '#115e59',
    900: '#134e4a',
    950: '#042f2e',
  },

  // Accent: Sunny Orange (cart, order total, jastip fee — appetite stimulating)
  accent: {
    50: '#fff7ed',
    100: '#ffedd5',
    200: '#fed7aa',
    300: '#fdba74',
    400: '#fb923c',
    500: '#f97316',  // ACCENT — sunny orange
    600: '#ea580c',
    700: '#c2410c',
    800: '#9a340f',
    900: '#7c2d12',
  },

  // Background: Warm Cream (not cold gray)
  cream: {
    50: '#fefcf7',   // PAGE BACKGROUND
    100: '#fdf8f0',  // SURFACE, secondary backgrounds
    200: '#f5ebe0',  // BORDERS, dividers
    300: '#e8dcc8',  // STRONGER borders, focus rings
    400: '#dcc8b0',
    500: '#c9b090',
    600: '#b09070',
    700: '#8d6e54',
    800: '#705640',
    900: '#5c4532',
  },

  // Text: Soft Slate (not harsh gray/black)
  slate: {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',  // MUTED text, placeholders
    500: '#64748b',  // HELPER text
    600: '#475569',  // BODY text
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',  // PRIMARY text — soft black
    950: '#020617',
  },

  // Status: Semantic & Warm
  success: {
    50: '#f0fdf4',
    100: '#dcfce7',  // SUCCESS BACKGROUND
    500: '#22c55e',
    600: '#16a34a',  // SUCCESS UI elements (on colored bg)
    700: '#15803d',  // SUCCESS TEXT on white (WCAG AA 4.5:1)
    800: '#166534',  // SUCCESS TEXT on white - even safer
  },
  warning: {
    50: '#fffbeb',
    100: '#fef3c7',  // WARNING BACKGROUND
    500: '#f59e0b',
    600: '#d97706',  // WARNING UI elements (on colored bg)
    700: '#b45309',  // WARNING TEXT on white (WCAG AA 4.5:1)
    800: '#92400e',  // WARNING TEXT on white - even safer
  },
  error: {
    50: '#fef2f2',
    100: '#fef2f2',  // ERROR BACKGROUND
    500: '#ef4444',
    600: '#dc2626',  // ERROR — destructive, failed
    700: '#b91c1c',
  },
  info: {
    50: '#eff6ff',
    100: '#dbeafe',  // INFO BACKGROUND
    500: '#3b82f6',
    600: '#2563eb',  // INFO — neutral info
    700: '#1d4ed8',
  },

  // Legacy aliases (for gradual migration)
  neutral: {
    50: '#fefcf7',
    100: '#fdf8f0',
    200: '#f5ebe0',
    300: '#e8dcc8',
    400: '#dcc8b0',
    500: '#c9b090',
    600: '#b09070',
    700: '#8d6e54',
    800: '#705640',
    900: '#5c4532',
    950: '#4a3728',
  },
};

// ============================================
// RADIUS SCALE — Friendlier (Rounder)
// ============================================

export const borderRadius = {
  sm: '0.375rem',   // 6px  — badges, pills, checkboxes
  md: '0.625rem',   // 10px — inputs, selects, buttons, badges
  lg: '0.875rem',   // 14px — cards, tables, dropdowns
  xl: '1.25rem',    // 20px — modals, main panels
  '2xl': '1.75rem', // 28px — main modal/panel, hero sections
  full: '9999px',   // avatars, status pills, FAB
};

// ============================================
// SPACING SCALE — Generous Base (6px)
// ============================================

export const spacing = {
  0: '0',
  1: '0.375rem',   // 6px
  2: '0.75rem',    // 12px
  3: '1.125rem',   // 18px
  4: '1.5rem',     // 24px
  5: '1.875rem',   // 30px
  6: '2.25rem',    // 36px
  8: '3rem',       // 48px
  10: '3.75rem',   // 60px
  12: '4.5rem',    // 72px
  16: '6rem',      // 96px
  20: '7.5rem',    // 120px
  24: '9rem',      // 144px
};

// ============================================
// SHADOWS — Soft, Warm, Layered
// ============================================

export const shadows = {
  sm: '0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.06)',      // cards, input focus
  md: '0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 6px -2px rgb(15 23 42 / 0.06)',   // modals, dropdowns
  lg: '0 12px 24px -4px rgb(15 23 42 / 0.10), 0 4px 12px -4px rgb(15 23 42 / 0.06)', // major overlays, sheets
  xl: '0 20px 40px -6px rgb(15 23 42 / 0.12), 0 8px 16px -6px rgb(15 23 42 / 0.08)', // rare: full-screen modal
  '2xl': '0 25px 50px -12px rgb(15 23 42 / 0.15)',
  inner: 'inset 0 2px 4px 0 rgb(15 23 42 / 0.05)',
  none: 'none',
};

// ============================================
// TRANSITIONS — Springy & Natural
// ============================================

export const transitions = {
  // cubic-bezier(0.34, 1.56, 0.64, 1) = gentle spring
  fast: '150ms cubic-bezier(0.34, 1.56, 0.64, 1)',   // hover, focus
  normal: '200ms cubic-bezier(0.34, 1.56, 0.64, 1)', // open/close, dropdown, modal
  slow: '300ms cubic-bezier(0.34, 1.56, 0.64, 1)',   // complex, sheets
};

// ============================================
// TYPOGRAPHY — Relaxed & Readable
// ============================================

export const typography = {
  fontSans: '"IBM Plex Sans", ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  fontMono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  lineHeight: {
    tight: '1.3',     // headings
    normal: '1.6',    // body text — relaxed
    relaxed: '1.8',   // generous reading
  },
  fontWeight: {
    normal: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  // Base font size scale (mobile-first)
  fontSize: {
    xs: '0.75rem',    // 12px — labels, captions
    sm: '0.875rem',   // 14px — secondary text
    base: '1rem',     // 16px — body (was 14px)
    lg: '1.125rem',   // 18px — large body
    xl: '1.25rem',    // 20px — small headings
    '2xl': '1.5rem',  // 24px — headings
    '3xl': '1.875rem',// 30px — large headings
    '4xl': '2.25rem', // 36px — hero
  },
};

// ============================================
// BREAKPOINTS — Mobile-First
// ============================================

export const breakpoints = {
  sm: '640px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  '2xl': '1536px',
};

// ============================================
// Z-INDEX SCALE
// ============================================

export const zIndex = {
  hide: -1,
  auto: 'auto',
  base: 0,
  docked: 10,
  dropdown: 100,
  sticky: 200,
  modal: 300,
  popover: 400,
  tooltip: 500,
  toast: 600,
};

// ============================================
// TOUCH TARGETS — Accessibility
// ============================================

export const touchTargets = {
  min: '48px',        // minimum touch target (WCAG)
  comfortable: '56px', // comfortable touch target
  spacious: '64px',   // primary actions, FAB
};

// ============================================
// SEMANTIC COLOR MAPPINGS (for Tailwind config)
// ============================================

export const semanticColors = {
  // Backgrounds
  'bg-page': 'colors.cream[50]',
  'bg-surface': 'colors.cream[100]',
  'bg-card': '#ffffff',
  'bg-input': '#ffffff',
  
  // Borders
  'border-default': 'colors.cream[200]',
  'border-strong': 'colors.cream[300]',
  'border-focus': 'colors.primary[600]',
  'border-error': 'colors.error[600]',
  
  // Text
  'text-primary': 'colors.slate[900]',
  'text-secondary': 'colors.slate[600]',
  'text-muted': 'colors.slate[500]',
  'text-inverse': '#ffffff',
  
  // Actions — AA contrast with white text
  'btn-primary-bg': 'colors.primary[700]',
  'btn-primary-hover': 'colors.primary[800]',
  'btn-primary-text': '#ffffff',
  'btn-secondary-bg': 'colors.cream[100]',
  'btn-secondary-hover': 'colors.cream[200]',
  'btn-secondary-text': 'colors.slate[900]',
  'btn-accent-bg': 'colors.accent[700]',
  'btn-accent-hover': 'colors.accent[800]',
  'btn-accent-text': '#ffffff',
  'btn-ghost-hover': 'colors.cream[100]',
  'btn-destructive-bg': 'colors.error[600]',
  'btn-destructive-hover': 'colors.error[700]',
  
  // Status
  'status-success': 'colors.success[600]',
  'status-success-bg': 'colors.success[100]',
  'status-warning': 'colors.warning[600]',
  'status-warning-bg': 'colors.warning[100]',
  'status-error': 'colors.error[600]',
  'status-error-bg': 'colors.error[100]',
  'status-info': 'colors.info[600]',
  'status-info-bg': 'colors.info[100]',
  
  // Rings (focus)
  'ring-primary': 'colors.primary[600]',
  'ring-error': 'colors.error[600]',
  'ring-success': 'colors.success[600]',
  'ring-offset': '#ffffff',
};

// ============================================
// COMPONENT DEFAULTS — Theme Personality
// ============================================

export const componentDefaults = {
  button: {
    height: {
      sm: '40px',   // comfortable
      md: '48px',   // standard (touch-friendly)
      lg: '56px',   // spacious
      icon: '48px',
    },
    radius: 'md',   // 10px
    fontWeight: 'medium',
    letterSpacing: '0.01em',
  },
  input: {
    height: '48px',  // touch-friendly
    radius: 'md',    // 10px
    padding: '0 16px',
    fontSize: 'base', // 16px — prevents zoom on iOS
    fontWeight: 'normal',
  },
  card: {
    radius: 'xl',    // 20px
    padding: '24px', // space-4 (24px)
    shadow: 'sm',
    hoverShadow: 'md',
    hoverLift: '2px',
  },
  modal: {
    radius: '2xl',   // 28px
    padding: '32px', // space-5 (30px) + 
    shadow: 'lg',
    backdrop: 'rgba(15, 23, 42, 0.4)', // warm dark
  },
  badge: {
    radius: 'full',
    padding: '4px 10px',
    fontSize: 'xs',
    fontWeight: 'semibold',
  },
  table: {
    rowHeight: '56px',      // comfortable
    rowHeightCompact: '48px',
    headerHeight: '48px',
    radius: 'lg',           // 14px
    borderColor: 'colors.cream[200]',
  },
  emptyState: {
    illustrationSize: '120px',
    titleSize: 'xl',        // 20px
    descriptionSize: 'base', // 16px
    actionSize: 'md',       // 48px height
  },
};

export default {
  colors,
  borderRadius,
  spacing,
  shadows,
  transitions,
  typography,
  breakpoints,
  zIndex,
  touchTargets,
  semanticColors,
  componentDefaults,
};