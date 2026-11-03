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
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
          hover: 'hsl(var(--primary-hover))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
          hover: 'hsl(var(--accent-hover))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        success: {
          DEFAULT: 'hsl(var(--success))',
          foreground: 'hsl(var(--success-foreground))',
          bg: 'hsl(var(--success-bg))',
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))',
          foreground: 'hsl(var(--warning-foreground))',
          bg: 'hsl(var(--warning-bg))',
        },
        info: {
          DEFAULT: 'hsl(var(--info))',
          foreground: 'hsl(var(--info-foreground))',
          bg: 'hsl(var(--info-bg))',
        },
        // Legacy aliases — komponen lama memakai `error-*` dan `cream-*`.
        // Dipetakan ke token shadcn supaya tidak jadi class yang tidak ada.
        error: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        cream: {
          50: 'hsl(var(--background))',
          100: 'hsl(var(--muted))',
          200: 'hsl(var(--border))',
          300: 'hsl(var(--input))',
          400: 'hsl(var(--muted-foreground))',
          800: 'hsl(var(--border))',
        },
      },
      borderRadius: {
        // Updated radius scale (friendlier)
        'sm': 'calc(var(--radius) - 2px)',      // 6px
        'md': 'var(--radius)',                   // 10px
        'lg': 'calc(var(--radius) + 4px)',       // 14px
        'xl': 'calc(var(--radius) + 10px)',      // 20px
        '2xl': 'calc(var(--radius) + 18px)',     // 28px
        'full': '9999px',
      },
      fontFamily: {
        sans: ['IBM Plex Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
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