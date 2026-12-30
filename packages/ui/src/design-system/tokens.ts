/**
 * Jastip Design System "NOTA" v3.1
 * Last Updated: 2026-12-30
 *
 * Two surfaces, one neutral core:
 * - storefront: warm paper, tenant brand accent, mobile-first customer flow.
 * - backoffice: cool chalk, Daun green primary, operational density for admin
 *   and Re-Jastiper, read-only density for Super Admin.
 *
 * CSS custom properties live in `tokens.css` next to this file and mirror these
 * values. Every text/background pair below meets WCAG 2.1 AA (>= 4.5:1); control
 * borders meet 3:1. Run `node design/check.mjs` to re-verify contrast and links.
 */

export const colors = {
  ink: {
    950: '#161A17',
    900: '#1F2621',
    800: '#2B322D',
    700: '#3A433D',
    600: '#4B544E',
    500: '#5E6A62',
    400: '#7C877F',
    300: '#A8B1AA',
    200: '#CFD6D1',
    100: '#E6EBE8',
    50: '#F2F5F3',
  },
  paper: {
    50: '#FFF9EE',
    100: '#FBF3E4',
    200: '#F2E7D5',
    300: '#E4D5BE',
    400: '#D2BE9F',
    500: '#B6A080',
  },
  white: '#FFFFFF',
  daun: {
    50: '#EAF4EF',
    100: '#D3E8DC',
    200: '#A8D1BC',
    300: '#6DB497',
    400: '#3A9575',
    600: '#176B50',
    700: '#0F5A43',
    800: '#0B4433',
    900: '#083326',
  },
  sambal: {
    50: '#FDF0EA',
    100: '#FADCCF',
    200: '#F3B69E',
    300: '#E98A68',
    400: '#DC6540',
    600: '#B93E1C',
    700: '#9E3318',
    800: '#7E2812',
    900: '#5E1E0D',
  },
  warning: {
    bg: '#FFF4D6',
    border: '#E7C56A',
    fg: '#5C3B00',
    solid: '#7A4E00',
    solidHover: '#5F3D00',
  },
  info: {
    bg: '#E8F2F8',
    border: '#9FC7DC',
    fg: '#164A6A',
    solid: '#1A577C',
    solidHover: '#12445F',
  },
  success: {
    bg: '#E6F3EA',
    border: '#9FD0AF',
    fg: '#17613A',
    solid: '#1B6B3F',
    solidHover: '#124E2D',
  },
  danger: {
    bg: '#FCEBE9',
    border: '#E8A8A2',
    fg: '#8F1F16',
    solid: '#A92A20',
    solidHover: '#861C15',
  },
  process: {
    bg: '#E9EDEA',
    border: '#C2CCC6',
    fg: '#2B322D',
    solid: '#2B322D',
    solidHover: '#3A433D',
  },
} as const;

export const typography = {
  fontFamily: {
    sans: '"Plus Jakarta Sans", "Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
    mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", monospace',
  },
  fontSize: {
    xs: '0.75rem',
    sm: '0.8125rem',
    base: '0.9375rem',
    md: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
  },
  lineHeight: {
    tight: 1.2,
    snug: 1.35,
    normal: 1.55,
  },
  fontWeight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
    extrabold: 800,
  },
  // Storefront headline drops one step on narrow screens; backoffice titles stay compact.
  storefront: {
    title: 'clamp(1.75rem, 6vw, 2.25rem)',
    section: '1.25rem',
    body: '0.9375rem',
  },
  backoffice: {
    pageTitle: '1.5rem',
    sectionTitle: '1rem',
    body: '0.875rem',
    table: '0.875rem',
  },
} as const;

export const spacing = {
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
} as const;

export const borderRadius = {
  xs: '6px',
  sm: '8px',
  md: '10px',
  lg: '14px',
  xl: '18px',
  '2xl': '24px',
  pill: '999px',
  control: {
    storefront: '10px',
    backoffice: '8px',
  },
  card: {
    storefront: '14px',
    backoffice: '10px',
  },
} as const;

export const shadows = {
  1: '0 1px 2px rgba(22, 26, 23, 0.06), 0 0 0 1px rgba(22, 26, 23, 0.03)',
  2: '0 6px 18px rgba(22, 26, 23, 0.10)',
  3: '0 18px 48px rgba(22, 26, 23, 0.16)',
  raised: '0 6px 18px rgba(22, 26, 23, 0.10)',
  overlay: '0 18px 48px rgba(22, 26, 23, 0.16)',
} as const;

export const transitions = {
  duration: {
    fast: '120ms',
    base: '160ms',
    slow: '240ms',
  },
  easing: {
    out: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  },
  motion: {
    // MOTION dial = 1. Only state feedback (color, border, focus, press); no decorative loops.
    default: 'color 160ms cubic-bezier(0.2, 0.8, 0.2, 1), background-color 160ms cubic-bezier(0.2, 0.8, 0.2, 1), border-color 160ms cubic-bezier(0.2, 0.8, 0.2, 1)',
    reduced: 'none',
  },
} as const;

export const breakpoints = {
  // Mobile-first: content breaks, not device names.
  sm: '480px',
  md: '768px',
  lg: '1024px',
  xl: '1280px',
  sidebar: '1024px',
  contentMax: '1440px',
  storefrontMax: '1040px',
  storefrontColumn: '640px',
} as const;

export const touchTargets = {
  min: '48px',      // PRD baseline
  compact: '44px',  // dense backoffice controls, still >= WCAG 2.5.8
  gap: '8px',
} as const;

export const zIndex = {
  sticky: 20,
  nav: 30,
  overlay: 40,
  modal: 50,
  toast: 60,
} as const;

export const semanticColors = {
  storefront: {
    background: colors.paper[50],
    surface: colors.white,
    subtle: colors.paper[100],
    media: colors.paper[200],
    mediaAlt: colors.paper[100],
    border: '#EBE2D2',
    borderStrong: '#D9CBB5',
    controlBorder: '#8C7D66', // 3.82:1 on paper, 4.01:1 on white
    textPrimary: colors.ink[950],
    textSecondary: colors.ink[600],
    textMuted: colors.ink[500], // 5.40:1 on paper, 5.65:1 on white
    placeholder: '#6B7670',    // 4.72:1 on white
    tenantBrand: {
      solid: colors.sambal[600],
      hover: colors.sambal[700],
      soft: colors.sambal[50],
      ink: colors.sambal[700],
    },
    accent: colors.sambal[600],
    accentHover: colors.sambal[700],
    accentContrast: colors.white,
    accentSoft: colors.sambal[50],
    accentInk: colors.sambal[700],
    focusRing: colors.sambal[700],
  },
  backoffice: {
    background: '#F2F5F3',
    surface: colors.white,
    subtle: colors.ink[50],
    media: colors.ink[100],
    mediaAlt: colors.ink[50],
    border: '#D6DFD9',
    borderStrong: '#B9C6BF',
    controlBorder: '#7A877F', // 3.42:1 on backoffice background, 3.75:1 on white
    textPrimary: colors.ink[950],
    textSecondary: colors.ink[600],
    textMuted: '#55615A',     // 6.47:1 on white
    placeholder: '#6B7670',
    accent: colors.daun[700],
    accentHover: colors.daun[800],
    accentContrast: colors.white,
    accentSoft: colors.daun[50],
    accentInk: colors.daun[700],
    focusRing: colors.daun[700],
    sidebar: {
      background: '#13201B',
      text: '#E7EFEA',
      muted: '#A7B8AF',
      active: '#1E3A2F',
      hover: '#193027',
      border: '#24372E',
      focus: '#B7E4D0',
    },
  },
  status: {
    WAITING_PAYMENT: {
      label: 'Menunggu Pembayaran',
      bg: colors.warning.bg,
      border: colors.warning.border,
      fg: colors.warning.fg,
      solid: colors.warning.solid,
    },
    PAYMENT_VERIFIED: {
      label: 'Pembayaran Diverifikasi',
      bg: colors.info.bg,
      border: colors.info.border,
      fg: colors.info.fg,
      solid: colors.info.solid,
    },
    READY_TO_PROCESS: {
      label: 'Siap Diproses',
      bg: colors.daun[50],
      border: colors.daun[200],
      fg: colors.daun[700],
      solid: colors.daun[700],
    },
    IN_PROCESS: {
      label: 'Diproses',
      bg: colors.process.bg,
      border: colors.process.border,
      fg: colors.process.fg,
      solid: colors.process.solid,
    },
    PURCHASE_PROOF_UPLOADED: {
      label: 'Bukti Pembelian Diunggah',
      bg: colors.sambal[50],
      border: colors.sambal[200],
      fg: colors.sambal[700],
      solid: colors.sambal[700],
    },
    COMPLETED: {
      label: 'Selesai',
      bg: colors.success.bg,
      border: colors.success.border,
      fg: colors.success.fg,
      solid: colors.success.solid,
    },
    FAILED_EXPIRED: {
      label: 'Gagal/Kadaluarsa',
      bg: colors.danger.bg,
      border: colors.danger.border,
      fg: colors.danger.fg,
      solid: colors.danger.solid,
    },
  },
} as const;

export const darkStatusColors = {
  WAITING_PAYMENT: { bg: '#3B2C0C', border: '#6E5317', fg: '#FFD98A' },
  PAYMENT_VERIFIED: { bg: '#103041', border: '#24566F', fg: '#9FD6F2' },
  READY_TO_PROCESS: { bg: '#113A2A', border: '#24644B', fg: '#9FE0C2' },
  IN_PROCESS: { bg: '#27312C', border: '#46564E', fg: '#DCE6E0' },
  PURCHASE_PROOF_UPLOADED: { bg: '#422015', border: '#7A3E2B', fg: '#F7B8A0' },
  COMPLETED: { bg: '#113A25', border: '#23653E', fg: '#A6E0B8' },
  FAILED_EXPIRED: { bg: '#431A16', border: '#7C322B', fg: '#F8B7B1' },
} as const;

export const darkSemanticColors = {
  storefront: {
    background: '#14110D',
    surface: '#1E1A15',
    subtle: '#27221C',
    media: '#2B231A',
    mediaAlt: '#241D16',
    border: '#3A332A',
    borderStrong: '#52483B',
    controlBorder: '#9C8D78', // 5.82:1 on dark background, 5.35:1 on dark card
    textPrimary: '#F9F2E6',
    textSecondary: '#D6CCBD',
    textMuted: '#B5AA99', // 8.22:1 on dark background, 7.56:1 on dark card
    placeholder: '#A79B8A', // 6.34:1 on dark card
    tenantBrand: {
      solid: '#B93E1C',
      hover: '#C64A24',
      soft: '#3A1D13',
      ink: '#F3B69E',
    },
    accent: '#B93E1C',
    accentHover: '#C64A24',
    accentContrast: colors.white,
    accentSoft: '#3A1D13',
    accentInk: '#F3B69E',
    focusRing: '#F3B69E',
  },
  backoffice: {
    background: '#0F1512',
    surface: '#161F1B',
    subtle: '#1E2A24',
    media: '#1E2A24',
    mediaAlt: '#17211C',
    border: '#2C3B34',
    borderStrong: '#40544A',
    controlBorder: '#869B90', // 6.25:1 on dark background, 5.70:1 on dark card
    textPrimary: '#F0F5F1',
    textSecondary: '#C5D2CB',
    textMuted: '#A6B6AD', // 8.73:1 on dark background, 7.96:1 on dark card
    placeholder: '#93A59B', // 6.50:1 on dark card
    accent: '#1D7B5C',
    accentHover: '#228563',
    accentContrast: colors.white,
    accentSoft: '#123125',
    accentInk: '#A8D8C2',
    focusRing: '#A8D8C2',
    sidebar: {
      background: '#0B110E',
      text: '#E7EFEA',
      muted: '#A7B8AF',
      active: '#1E3A2F',
      hover: '#14261F',
      border: '#22332B',
      focus: '#B7E4D0',
    },
  },
  status: darkStatusColors,
} as const;

export const themeNames = ['light', 'dark'] as const;
export type ThemeName = (typeof themeNames)[number];

export const statusOrder = [
  'WAITING_PAYMENT',
  'PAYMENT_VERIFIED',
  'READY_TO_PROCESS',
  'IN_PROCESS',
  'PURCHASE_PROOF_UPLOADED',
  'COMPLETED',
  'FAILED_EXPIRED',
] as const;

export type OrderStatus = (typeof statusOrder)[number];

export const paymentStatus = {
  SUBMITTED: { label: 'Menunggu Verifikasi', tone: 'waiting' },
  VERIFIED: { label: 'Terverifikasi', tone: 'completed' },
  REJECTED: { label: 'Ditolak', tone: 'failed' },
} as const;

export const componentDefaults = {
  button: {
    minHeight: touchTargets.min,
    radius: { storefront: borderRadius.control.storefront, backoffice: borderRadius.control.backoffice },
    paddingX: '16px',
    fontSize: typography.fontSize.md,
    fontWeight: typography.fontWeight.semibold,
  },
  input: {
    minHeight: touchTargets.min,
    radius: { storefront: borderRadius.control.storefront, backoffice: borderRadius.control.backoffice },
    borderWidth: '1px',
    fontSize: '16px', // avoids mobile zoom, still comfortable on desktop
  },
  card: {
    radius: { storefront: borderRadius.card.storefront, backoffice: borderRadius.card.backoffice },
    borderWidth: '1px',
    padding: '16px',
  },
  menuCard: {
    imageAspect: '4 / 3',
    priceSplit: 'Harga menu and fee jastip are always separate rows and never one combined price.',
  },
  orderSummary: {
    rows: ['Subtotal menu', 'Total fee jastip', 'Total tagihan'],
    // Example contract from PRD A-01: menu 20.000 x 2 + fee 5.000 x 2 = 40.000 + 10.000 = 50.000.
    feeRule: 'flat Rupiah per unit quantity, one value per tenant, calculated server-side',
  },
  receipt: {
    output: 'PNG',
    width: '720px reference canvas',
    numbering: ['ORD-YYYYMMDD-XXXXXX', 'RCP-YYYYMMDD-XXXXXX', 'JST-YYYYMMDD-XXXXXX'],
  },
  table: {
    // Below 768px, rows become stacked label-value cards; no hidden overflow.
    reflowBreakpoint: breakpoints.md,
  },
} as const;

export const brandDefaults = {
  fallback: colors.sambal[600],
  resolvedBy: 'resolveTenantBrand',
} as const;

export type ResolvedTenantBrand = {
  solid: string;
  hover: string;
  soft: string;
  ink: string;
  onSolid: '#FFFFFF';
};

const clampByte = (value: number) => Math.min(255, Math.max(0, Math.round(value)));

const parseHex = (hex: string): [number, number, number] => {
  const clean = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [185, 62, 28];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
};

const toHex = (rgb: [number, number, number]) =>
  `#${rgb.map((channel) => clampByte(channel).toString(16).padStart(2, '0')).join('')}`.toUpperCase();

const mix = (a: [number, number, number], b: [number, number, number], amount: number): [number, number, number] => [
  a[0] + (b[0] - a[0]) * amount,
  a[1] + (b[1] - a[1]) * amount,
  a[2] + (b[2] - a[2]) * amount,
];

const relativeLuminance = (rgb: [number, number, number]) => {
  const linear = rgb.map((channel) => {
    const value = channel / 255;
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
};

export const contrastRatio = (foreground: string, background: string) => {
  const fg = relativeLuminance(parseHex(foreground));
  const bg = relativeLuminance(parseHex(background));
  return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
};

/**
 * Tenant `primary_color` is free-form from settings. Never trust it as a
 * button background or link text until it passes AA against the active surface:
 * - light: darken toward ink until white text reaches 4.5:1; derive link text
 *   by darkening until paper reaches 4.5:1; keep tints as a 10% mix on white.
 * - dark: keep white text >= 4.5:1 (and keep the solid accent >= 3:1 against the
 *   dark card when possible); derive link text by lightening toward white until
 *   dark card reaches 7:1 so soft tints keep a 4.5:1 margin; keep tints as an
 *   18% mix on the dark card.
 */
export const resolveTenantBrand = (
  inputHex?: string | null,
  theme: ThemeName = 'light',
): ResolvedTenantBrand => {
  const base = parseHex(inputHex ?? brandDefaults.fallback);
  const ink = parseHex(colors.ink[950]);
  const white = parseHex(colors.white);
  const paper = parseHex(colors.paper[50]);
  const darkCard = parseHex(darkSemanticColors.storefront.surface);

  let solid = base;
  for (let step = 0; step <= 10; step += 1) {
    const candidate = mix(base, ink, step * 0.08);
    if (contrastRatio(toHex(candidate), '#FFFFFF') >= 4.5) {
      solid = candidate;
      break;
    }
  }

  if (theme === 'dark') {
    if (contrastRatio(toHex(solid), toHex(darkCard)) < 3) {
      for (let step = 1; step <= 20; step += 1) {
        const candidate = mix(solid, white, step * 0.04);
        if (
          contrastRatio(toHex(candidate), '#FFFFFF') >= 4.5 &&
          contrastRatio(toHex(candidate), toHex(darkCard)) >= 3
        ) {
          solid = candidate;
          break;
        }
      }
    }

    let inkColor = solid;
    for (let step = 1; step <= 20; step += 1) {
      const candidate = mix(base, white, step * 0.05);
      if (contrastRatio(toHex(candidate), toHex(darkCard)) >= 7) {
        inkColor = candidate;
        break;
      }
    }

    let hover = mix(solid, white, 0.08);
    if (contrastRatio(toHex(hover), '#FFFFFF') < 4.5) {
      hover = mix(solid, ink, 0.18);
    }
    const soft = mix(base, darkCard, 0.82);

    return {
      solid: toHex(solid),
      hover: toHex(hover),
      soft: toHex(soft),
      ink: toHex(inkColor),
      onSolid: '#FFFFFF',
    };
  }

  let inkColor = solid;
  for (let step = 1; step <= 8; step += 1) {
    const candidate = mix(solid, ink, step * 0.1);
    if (contrastRatio(toHex(candidate), toHex(paper)) >= 4.5) {
      inkColor = candidate;
      break;
    }
  }

  const hover = mix(solid, ink, 0.18);
  const soft = mix(base, white, 0.88);

  return {
    solid: toHex(solid),
    hover: toHex(hover),
    soft: toHex(soft),
    ink: toHex(inkColor),
    onSolid: '#FFFFFF',
  };
};

export const designSystem = {
  name: 'NOTA',
  version: '3.1',
  updated: '2026-12-30',
  themes: themeNames,
  dials: { energy: 2, rhythm: 2, motion: 1 },
} as const;

export default {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  transitions,
  breakpoints,
  touchTargets,
  zIndex,
  semanticColors,
  darkSemanticColors,
  darkStatusColors,
  themeNames,
  statusOrder,
  paymentStatus,
  componentDefaults,
  brandDefaults,
  designSystem,
  resolveTenantBrand,
  contrastRatio,
};
