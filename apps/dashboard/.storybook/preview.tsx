/** @type { import('@storybook/react-vite').Preview } */
import React from 'react';
import { ThemeProvider } from '@jastip/ui';
import '../src/app/globals.css';

const preview = {
  parameters: {
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: 'todo'
    },
    backgrounds: {
      default: 'cream',
      values: [
        { name: 'cream', value: '#fefcf7' },
        { name: 'white', value: '#ffffff' },
        { name: 'slate-100', value: '#f1f5f9' },
        { name: 'dark', value: '#0f172a' },
      ],
    },
    layout: 'centered',
    docs: {
      description: {
        component: 'Jastip Dashboard — Shopping Friendly & Casual'
      }
    }
  },
  decorators: [
    (Story) => React.createElement(ThemeProvider, { defaultTheme: "light" },
      React.createElement('div', { className: "p-4 min-h-[200px]" },
        React.createElement(Story)
      )
    ),
    (Story) => React.createElement('div', { className: "bg-background" },
      React.createElement(Story)
    ),
  ],
  globalTypes: {
    theme: {
      description: 'Global theme for components',
      defaultValue: 'light',
      toolbar: {
        title: 'Theme',
        icon: 'circlehollow',
        items: ['light', 'dark'],
        dynamicTitle: true,
      },
    },
  },
};

export default preview;