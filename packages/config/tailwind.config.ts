import tailwindcssAnimate from 'tailwindcss-animate';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    '../../apps/**/*.{js,ts,jsx,tsx,mdx}',
    '../../packages/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // NOTA design system tokens (packages/ui/src/design-system/tokens.css).
        // Tailwind names map to semantic CSS variables so light/dark switch via
        // data-surface + data-theme without duplicating colours in components.
        border: 'var(--surface-border)',
        input: 'var(--surface-border-control)',
        ring: 'var(--focus-ring)',
        background: 'var(--surface-bg)',
        foreground: 'var(--text-primary)',
        primary: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-contrast)',
          hover: 'var(--accent-hover)',
          ink: 'var(--accent-ink)',
          soft: 'var(--accent-soft)',
        },
        secondary: {
          DEFAULT: 'var(--surface-subtle)',
          foreground: 'var(--text-primary)',
        },
        destructive: {
          DEFAULT: 'var(--danger-solid)',
          foreground: '#FFFFFF',
        },
        danger: {
          DEFAULT: 'var(--danger-solid)',
          bg: 'var(--danger-bg)',
          fg: 'var(--danger-fg)',
          border: 'var(--danger-border)',
          solid: 'var(--danger-solid)',
          hover: 'var(--danger-solid-hover)',
        },
        muted: {
          DEFAULT: 'var(--surface-subtle)',
          foreground: 'var(--text-muted)',
        },
        accent: {
          DEFAULT: 'var(--accent)',
          foreground: 'var(--accent-contrast)',
          hover: 'var(--accent-hover)',
          ink: 'var(--accent-ink)',
          soft: 'var(--accent-soft)',
        },
        popover: {
          DEFAULT: 'var(--surface-card)',
          foreground: 'var(--text-primary)',
        },
        card: {
          DEFAULT: 'var(--surface-card)',
          foreground: 'var(--text-primary)',
        },
        surface: {
          bg: 'var(--surface-bg)',
          card: 'var(--surface-card)',
          subtle: 'var(--surface-subtle)',
          media: 'var(--surface-media)',
          border: 'var(--surface-border)',
          control: 'var(--surface-border-control)',
        },
        sidebar: {
          bg: 'var(--sidebar-bg)',
          text: 'var(--sidebar-text)',
          muted: 'var(--sidebar-muted)',
          active: 'var(--sidebar-active)',
          hover: 'var(--sidebar-hover)',
          border: 'var(--sidebar-border)',
          focus: 'var(--sidebar-focus)',
        },
        nav: {
          bg: 'var(--nav-bg)',
          border: 'var(--nav-border)',
        },
        success: {
          DEFAULT: 'var(--success-solid)',
          foreground: 'var(--success-fg)',
          bg: 'var(--success-bg)',
          border: 'var(--success-border)',
        },
        warning: {
          DEFAULT: 'var(--warning-solid)',
          foreground: 'var(--warning-fg)',
          bg: 'var(--warning-bg)',
          border: 'var(--warning-border)',
        },
        info: {
          DEFAULT: 'var(--info-solid)',
          foreground: 'var(--info-fg)',
          bg: 'var(--info-bg)',
          border: 'var(--info-border)',
        },
        error: {
          DEFAULT: 'var(--danger-solid)',
          foreground: 'var(--danger-fg)',
        },
        cream: {
          50: 'var(--surface-bg)',
          100: 'var(--surface-subtle)',
          200: 'var(--surface-border)',
          300: 'var(--surface-border-control)',
          400: 'var(--text-muted)',
          800: 'var(--surface-border)',
        },
      },
      borderRadius: {
        sm: 'var(--radius-sm)',
        md: 'var(--radius-md)',
        lg: 'var(--radius-lg)',
        xl: 'var(--radius-xl)',
        '2xl': 'var(--radius-2xl)',
        full: '9999px',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'Plus Jakarta Sans', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        // Relaxed scale
        'base': ['1rem', { lineHeight: '1.6' }],  // 16px
        'lg': ['1.125rem', { lineHeight: '1.6' }], // 18px
      },
      spacing: {
        // 6px base scale additions
        '1': '0.375rem',   // 6px
        '3': '1.125rem',   // 18px
        '5': '1.875rem',   // 30px
      },
      transitionTimingFunction: {
        'spring': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      boxShadow: {
        'warm-sm': '0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.06)',
        'warm-md': '0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 6px -2px rgb(15 23 42 / 0.06)',
        'warm-lg': '0 12px 24px -4px rgb(15 23 42 / 0.10), 0 4px 12px -4px rgb(15 23 42 / 0.06)',
      },
      minHeight: {
        'touch': '48px',
        'touch-comfortable': '56px',
        'touch-spacious': '64px',
      },
      minWidth: {
        'touch': '48px',
        'touch-comfortable': '56px',
        'touch-spacious': '64px',
      },
    },
  },
  plugins: [tailwindcssAnimate],
};