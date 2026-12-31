import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { OverrideTable, type OverrideRow } from './OverrideTable';

const meta: Meta<typeof OverrideTable> = {
  title: 'Components/OverrideTable',
  component: OverrideTable,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Daftar kartu restoran untuk mengatur biaya jastip override per restoran. Kosongkan isian untuk memakai biaya default.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

function OverrideTableDemo({
  initialRows,
  disabled = false,
}: {
  initialRows: OverrideRow[];
  disabled?: boolean;
}) {
  const [rows, setRows] = useState<OverrideRow[]>(initialRows);
  const handleChange = (restaurantId: string, fee: number | null) => {
    setRows((current) =>
      current.map((row) =>
        row.restaurantId === restaurantId ? { ...row, overrideFee: fee } : row
      )
    );
  };

  return (
    <div className="max-w-2xl">
      <OverrideTable rows={rows} onChange={handleChange} disabled={disabled} />
    </div>
  );
}

const SAMPLE_ROWS: OverrideRow[] = [
  {
    restaurantId: 'resto-1',
    restaurantName: 'Sate Khas Senayan',
    defaultFee: 3000,
    overrideFee: 2500,
  },
  {
    restaurantId: 'resto-2',
    restaurantName: 'Warung Nasi Padang Bu Tini',
    defaultFee: 3000,
    overrideFee: null,
  },
  {
    restaurantId: 'resto-3',
    restaurantName: 'Kopi Kenangan',
    defaultFee: 2000,
    overrideFee: null,
  },
];

export const Default: Story = {
  render: () => <OverrideTableDemo initialRows={SAMPLE_ROWS} />,
};

export const Disabled: Story = {
  render: () => <OverrideTableDemo initialRows={SAMPLE_ROWS} disabled />,
};

export const Kosong: Story = {
  render: () => <OverrideTableDemo initialRows={[]} />,
};
