import type { Meta, StoryObj } from '@storybook/react';
import { ThemeProvider, useTheme } from './ThemeProvider';
import { Button } from './Button';
import { Input } from './Input';
import { Select } from './Select';
import { Card } from './Card';
import { Badge } from './Badge';

const meta: Meta<typeof ThemeProvider> = {
  title: 'Components/ThemeProvider',
  component: ThemeProvider,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Theme context provider with localStorage persistence, system preference detection, and smooth transitions.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <ThemeProvider defaultTheme="light">
        <Story />
      </ThemeProvider>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

const ThemeToggle = () => {
  const { theme, setTheme, isDark, toggleTheme } = useTheme();
  // theme is the resolved theme ('light' | 'dark'), isDark tells us if dark
  const isSystem = !isDark && theme === 'light'; // This is a simplification; we can't detect system from resolved theme alone
  
  return (
    <Card className="max-w-md">
      <h3 className="font-semibold text-slate-900 mb-4">Theme Tester</h3>
      <div className="space-y-2 text-sm text-slate-600">
        <p>Resolved: <span className="font-mono text-primary">{theme}</span></p>
        <p>isDark: <span className="font-mono text-primary">{String(isDark)}</span></p>
      </div>
      <div className="flex gap-2">
        <Button
          variant={theme === 'light' ? 'default' : 'outline'}
          onClick={() => setTheme('light')}
        >
          Light
        </Button>
        <Button
          variant={theme === 'dark' ? 'default' : 'outline'}
          onClick={() => setTheme('dark')}
        >
          Dark
        </Button>
        <Button
          variant="outline"
          onClick={() => setTheme('system')}
        >
          System
        </Button>
        <Button variant="ghost" onClick={toggleTheme}>
          Toggle
        </Button>
      </div>
    </Card>
  );
};

export const Default: Story = {
  render: () => <ThemeToggle />,
};

const ThemedCard = ({ children, isDark }: { children: React.ReactNode; isDark: boolean }) => (
  <Card className={isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-cream-200'}>
    {children}
  </Card>
);

export const ThemedComponents: Story = {
  decorators: [
    (Story) => (
      <ThemeProvider defaultTheme="light">
        <Story />
      </ThemeProvider>
    ),
  ],
  render: () => (
    <div className="space-y-6 max-w-2xl">
      <div className="grid gap-6 md:grid-cols-2">
        <ThemedCard isDark={false}>
          <h3 className="font-semibold text-slate-900 mb-4">Light Theme</h3>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button variant="default">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
            </div>
            <div className="space-y-2 max-w-md">
              <Input placeholder="Input field" />
              <Select
                placeholder="Select option"
                options={[{ value: '1', label: 'Option 1' }, { value: '2', label: 'Option 2' }]}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">Default</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="destructive">Destructive</Badge>
            </div>
          </div>
        </ThemedCard>
        <ThemedCard isDark={true}>
          <h3 className="font-semibold text-cream-100 mb-4">Dark Theme</h3>
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button variant="default">Primary</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
            </div>
            <div className="space-y-2 max-w-md">
              <Input placeholder="Input field" />
              <Select
                placeholder="Select option"
                options={[{ value: '1', label: 'Option 1' }, { value: '2', label: 'Option 2' }]}
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Badge variant="default">Default</Badge>
              <Badge variant="success">Success</Badge>
              <Badge variant="warning">Warning</Badge>
              <Badge variant="destructive">Destructive</Badge>
            </div>
          </div>
        </ThemedCard>
      </div>
    </div>
  ),
};

export const SystemPreference: Story = {
  render: () => (
    <ThemeProvider defaultTheme="system">
      <ThemeToggle />
    </ThemeProvider>
  ),
};