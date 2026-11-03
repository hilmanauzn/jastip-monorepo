/** @type { import('@storybook/react-vite').StorybookConfig } */
const path = require('path');

module.exports = {
  stories: [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)"
  ],
  addons: [
    '@storybook/addon-essentials',
    '@storybook/addon-interactions',
    '@storybook/addon-links',
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
  ],
  framework: {
    name: '@storybook/react-vite',
    options: {},
  },
  viteFinal: async (config) => {
    config.resolve = config.resolve || {};
    config.resolve.alias = {
      ...config.resolve.alias,
      '@jastip/config': path.resolve(__dirname, '../../config'),
    };

    // Inline Tailwind config with correct content paths for UI package
    config.css = config.css || {};
    config.css.postcss = {
      plugins: [
        require('tailwindcss')({
          content: [
            path.resolve(__dirname, '../src/**/*.{js,ts,jsx,tsx,mdx}'),
            path.resolve(__dirname, '../../config/tailwind.config.ts'),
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
              },
              borderRadius: {
                'sm': 'calc(var(--radius) - 2px)',
                'md': 'var(--radius)',
                'lg': 'calc(var(--radius) + 4px)',
                'xl': 'calc(var(--radius) + 10px)',
                '2xl': 'calc(var(--radius) + 18px)',
                'full': '9999px',
              },
              fontFamily: {
                sans: ['IBM Plex Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
                mono: ['var(--font-mono)', 'JetBrains Mono', 'ui-monospace', 'monospace'],
              },
              fontSize: {
                'base': ['1rem', { lineHeight: '1.6' }],
                'lg': ['1.125rem', { lineHeight: '1.6' }],
              },
              spacing: {
                '1': '0.375rem',
                '3': '1.125rem',
                '5': '1.875rem',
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
          plugins: [],
        }),
        require('autoprefixer')(),
      ],
    };

    return config;
  },
};