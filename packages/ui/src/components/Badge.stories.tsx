import type { Meta, StoryObj } from '@storybook/react';
import { Badge } from './Badge';

const meta: Meta<typeof Badge> = {
  title: 'Components/Badge',
  component: Badge,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Pill-shaped badge with semantic color variants. Friendly rounded-full, subtle pulse animation for "new" status.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'secondary', 'destructive', 'outline', 'success', 'warning', 'info'],
    },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: { children: 'Primary', variant: 'default' },
};

export const Secondary: Story = {
  args: { children: 'Secondary', variant: 'secondary' },
};

export const Success: Story = {
  args: { children: 'Lunas', variant: 'success' },
};

export const Warning: Story = {
  args: { children: 'Menunggu', variant: 'warning' },
};

export const Destructive: Story = {
  args: { children: 'Dibatalkan', variant: 'destructive' },
};

export const Info: Story = {
  args: { children: 'Info', variant: 'info' },
};

export const Outline: Story = {
  args: { children: 'Outline', variant: 'outline' },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Badge variant="default">Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="success">Sukses / Lunas</Badge>
      <Badge variant="warning">Peringatan / Menunggu</Badge>
      <Badge variant="destructive">Error / Batal</Badge>
      <Badge variant="info">Informasi</Badge>
      <Badge variant="outline">Outline</Badge>
    </div>
  ),
};

export const StatusBadges: Story = {
  render: () => (
    <div className="flex flex-wrap gap-3">
      <Badge variant="success" className="gap-1.5">
        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
        Lunas
      </Badge>
      <Badge variant="warning" className="gap-1.5">
        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l3 3a1 1 0 001.414 0l3-3a1 1 0 00-.293-.707V6z" clipRule="evenodd" /></svg>
        Menunggu
      </Badge>
      <Badge variant="destructive" className="gap-1.5">
        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" /></svg>
        Dibatalkan
      </Badge>
      <Badge variant="info" className="gap-1.5">
        <svg className="h-3 w-3" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" /></svg>
        Info
      </Badge>
    </div>
  ),
};

export const WithPulse: Story = {
  render: () => (
    <Badge variant="success" className="animate-pulse-subtle">
      Baru
    </Badge>
  ),
};

export const SizeVariants: Story = {
  render: () => (
    <div className="flex items-center gap-3">
      <Badge className="px-2 py-0.5 text-xs">Extra Small</Badge>
      <Badge className="px-2.5 py-0.5 text-xs">Default</Badge>
      <Badge className="px-3 py-1 text-sm">Large</Badge>
    </div>
  ),
};