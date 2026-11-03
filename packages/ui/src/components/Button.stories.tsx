import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { Button } from './Button';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Versatile button component with multiple variants, sizes, and states. Uses warm teal primary, sunny orange accent, and friendly spring transitions.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    variant: {
      control: 'select',
      options: ['default', 'destructive', 'outline', 'secondary', 'ghost', 'link'],
      description: 'Visual style variant',
    },
    size: {
      control: 'select',
      options: ['default', 'sm', 'lg', 'icon'],
      description: 'Button size',
    },
    disabled: {
      control: 'boolean',
      description: 'Disable the button',
    },
    loading: {
      control: 'boolean',
      description: 'Show loading spinner',
    },
    asChild: {
      control: 'boolean',
      description: 'Render as child component (for polymorphic links)',
    },
    onClick: { action: 'clicked' },
  },
  args: { onClick: fn() },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = {
  args: {
    children: 'Simpan Perubahan',
    variant: 'default',
  },
};

export const Secondary: Story = {
  args: {
    children: 'Batal',
    variant: 'secondary',
  },
};

export const Accent: Story = {
  args: {
    children: 'Buat Pesanan',
    variant: 'default',
    className: 'bg-accent hover:bg-accent-hover', // Accent orange for cart/order
  },
};

export const Outline: Story = {
  args: {
    children: 'Preview',
    variant: 'outline',
  },
};

export const Ghost: Story = {
  args: {
    children: 'Mungkin Nanti',
    variant: 'ghost',
  },
};

export const Destructive: Story = {
  args: {
    children: 'Hapus',
    variant: 'destructive',
  },
};

export const Small: Story = {
  args: {
    children: 'Kecil',
    size: 'sm',
  },
};

export const Large: Story = {
  args: {
    children: 'Besar',
    size: 'lg',
  },
};

export const IconButton: Story = {
  args: {
    size: 'icon',
    'aria-label': 'Tambah',
    children: <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>,
  },
};

export const Loading: Story = {
  args: {
    children: 'Menyimpan...',
    loading: true,
  },
};

export const Disabled: Story = {
  args: {
    children: 'Tidak Tersedia',
    disabled: true,
  },
};

export const AllVariants: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4 items-center">
      <Button variant="default">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Destructive</Button>
      <Button variant="link">Link</Button>
    </div>
  ),
};

export const AllSizes: Story = {
  render: () => (
    <div className="flex items-center gap-4">
      <Button size="sm">Small</Button>
      <Button size="default">Default</Button>
      <Button size="lg">Large</Button>
      <Button size="icon" aria-label="Icon"><svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg></Button>
    </div>
  ),
};

export const PressScaleDemo: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4 items-center">
      <p className="text-sm text-slate-500 w-full">Tekan dan tahan tombol di bawah untuk melihat animasi press scale (scale 0.98):</p>
      <Button variant="default">Primary (tekan)</Button>
      <Button variant="secondary">Secondary (tekan)</Button>
      <Button variant="outline">Outline (tekan)</Button>
      <Button variant="destructive">Destructive (tekan)</Button>
    </div>
  ),
};

export const FocusRingDemo: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4 items-center">
      <p className="text-sm text-slate-500 w-full">Gunakan Tab untuk melihat warm focus ring (teal primary):</p>
      <Button variant="default">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
      <Button variant="ghost">Ghost</Button>
      <Button variant="destructive">Destructive</Button>
    </div>
  ),
};

export const SpringTransitionDemo: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4 items-center">
      <p className="text-sm text-slate-500 w-full">Hover untuk melihat spring transition (200ms, cubic-bezier):</p>
      <Button variant="default">Primary</Button>
      <Button variant="secondary">Secondary</Button>
      <Button variant="outline">Outline</Button>
    </div>
  ),
};