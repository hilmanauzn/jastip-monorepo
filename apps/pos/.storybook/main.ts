/** @type { import('@storybook/react-vite').StorybookConfig } */
const path = require('path');

module.exports = {
  stories: [
    "../src/**/*.mdx",
    "../src/**/*.stories.@(js|jsx|mjs|ts|tsx)",
    "../../packages/ui/src/**/*.stories.@(js|jsx|mjs|ts|tsx)"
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
      '@jastip/config': path.resolve(__dirname, '../../packages/config'),
    };

    // Inline PostCSS config to ensure it works in both dev and build
    config.css = config.css || {};
    config.css.postcss = {
      plugins: [
        require('tailwindcss')({ config: path.resolve(__dirname, './tailwind.config.ts') }),
        require('autoprefixer')(),
      ],
    };

    return config;
  },
  // Output to app-specific directory
  outputDir: path.resolve(__dirname, '../storybook-static'),
};