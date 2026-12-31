import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { ColorPicker, type ColorPreset } from './ColorPicker';

const meta: Meta<typeof ColorPicker> = {
  title: 'Components/ColorPicker',
  component: ColorPicker,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Pemilih warna dengan preset brand, input hex, pratinjau warna besar, dan tombol salin ke clipboard.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-full max-w-md">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

interface DemoProps {
  initialValue?: string;
  presets?: ColorPreset[];
  helperText?: string;
  error?: string;
  disabled?: boolean;
}

function ColorPickerDemo({
  initialValue = '#0d9488',
  presets,
  helperText = 'Warna ini dipakai untuk tombol utama dan aksen toko.',
  error,
  disabled = false,
}: DemoProps) {
  const [value, setValue] = React.useState(initialValue);
  return (
    <div className="w-full space-y-3">
      <ColorPicker
        value={value}
        onChange={setValue}
        label="Warna utama toko"
        helperText={helperText}
        error={error}
        presets={presets}
        disabled={disabled}
      />
      <p className="font-mono text-xs text-muted-foreground">Nilai tersimpan: {value}</p>
    </div>
  );
}

export const Default: Story = {
  render: () => <ColorPickerDemo />,
};

const customPresets: ColorPreset[] = [
  { name: 'Teal Jastip', hex: '#0d9488' },
  { name: 'Oranye Ceria', hex: '#f97316' },
  { name: 'Krem Hangat', hex: '#fefcf7' },
  { name: 'Hijau Daun', hex: '#15803d' },
];

export const CustomPresets: Story = {
  render: () => <ColorPickerDemo initialValue="#f97316" presets={customPresets} />,
};

export const DisabledWithError: Story = {
  render: () => (
    <ColorPickerDemo
      initialValue="#0f766e"
      disabled
      error="Warna utama belum dipilih."
      helperText="Hubungi admin untuk mengubah warna toko."
    />
  ),
};
