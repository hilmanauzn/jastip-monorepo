import type { Preview } from '@storybook/react-vite';
import React from 'react';
import { ThemeProvider } from '../src/components/ThemeProvider';
import '../src/storybook-globals.css';

const preview: Preview = {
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
        component: 'Jastip UI Components — Shopping Friendly & Casual'
      }
    }
  },
  decorators: [
    (Story) => (
      <ThemeProvider defaultTheme="light">
        <div className="p-4 min-h-[200px]">
          <Story />
        </div>
      </ThemeProvider>
    ),
    (Story) => (
      <div className="bg-background">
        <Story />
      </div>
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