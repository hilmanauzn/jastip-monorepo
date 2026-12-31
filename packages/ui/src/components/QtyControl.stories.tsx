import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { QtyControl, type QtyControlProps } from './QtyControl';

const meta: Meta<typeof QtyControl> = {
  title: 'Components/QtyControl',
  component: QtyControl,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Kontrol jumlah pesanan dengan tombol kurangi/tambah besar dan input angka yang dapat diedit. Nilai selalu dibatasi pada min/max.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

function QtyDemo({
  initial = 1,
  ...props
}: Omit<QtyControlProps, 'value' | 'onChange'> & { initial?: number }) {
  const [value, setValue] = React.useState(initial);

  return (
    <div className="flex flex-col items-center gap-2">
      <QtyControl {...props} value={value} onChange={setValue} />
      <p className="text-sm text-muted-foreground">
        Nilai saat ini: <span className="font-semibold text-foreground">{value}</span>
      </p>
    </div>
  );
}

export const Default: Story = {
  render: () => <QtyDemo initial={2} />,
};

export const WithMax: Story = {
  render: () => <QtyDemo initial={4} max={5} label="Jumlah porsi" />,
};

export const Large: Story = {
  render: () => <QtyDemo initial={1} size="lg" label="Jumlah kotak" />,
};

export const Disabled: Story = {
  render: () => <QtyDemo initial={3} disabled />,
};
