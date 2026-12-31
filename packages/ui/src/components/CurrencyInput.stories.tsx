import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { CurrencyInput, type CurrencyInputProps } from './CurrencyInput';

const meta: Meta<typeof CurrencyInput> = {
  title: 'Components/CurrencyInput',
  component: CurrencyInput,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Input nominal rupiah dengan prefix Rp, format ribuan otomatis saat blur, dan tombol hapus. Saat fokus, angka ditampilkan polos agar mudah diketik.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

type DemoProps = Omit<CurrencyInputProps, 'value' | 'onChange'> & {
  initialValue?: number | null;
};

function CurrencyInputDemo({ initialValue = null, ...rest }: DemoProps) {
  const [value, setValue] = React.useState<number | null>(initialValue);

  return (
    <div className="w-[360px] max-w-full">
      <CurrencyInput {...rest} value={value} onChange={setValue} />
      <p className="mt-2 text-sm text-muted-foreground">
        Nilai tersimpan:{' '}
        <span className="font-mono font-medium tabular-nums text-foreground">
          {value === null ? 'kosong' : value.toLocaleString('id-ID')}
        </span>
      </p>
    </div>
  );
}

export const Default: Story = {
  render: () => (
    <CurrencyInputDemo
      label="Nominal"
      placeholder="0"
      helperText="Ketik angka, kami rapikan otomatis saat selesai."
    />
  ),
};

export const WithInitialValue: Story = {
  render: () => (
    <CurrencyInputDemo
      label="Nominal"
      initialValue={12500}
      helperText="Klik ikon x untuk menghapus nominal."
    />
  ),
};

export const WithError: Story = {
  render: () => (
    <CurrencyInputDemo
      label="Nominal"
      initialValue={5000}
      error="Nominal minimal Rp10.000"
    />
  ),
};
