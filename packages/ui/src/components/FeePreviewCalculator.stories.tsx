import type { Meta, StoryObj } from '@storybook/react';
import { FeePreviewCalculator } from './FeePreviewCalculator';

const meta: Meta<typeof FeePreviewCalculator> = {
  title: 'Components/FeePreviewCalculator',
  component: FeePreviewCalculator,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Pratinjau rincian biaya pesanan: subtotal, biaya jastip sesuai aturan atau override, pajak, ongkir, dan grand total.',
      },
    },
  },
  tags: ['autodocs'],
  render: (args) => (
    <div className="mx-auto max-w-md">
      <FeePreviewCalculator {...args} />
    </div>
  ),
};

export default meta;
type Story = StoryObj<typeof meta>;

export const PerKelipatan: Story = {
  args: {
    subtotal: 85000,
    qtyIncludeJastip: 12,
    rule: { type: 'PER_MULTIPLE', fee: 3000, multiple: 6 },
    taxServicePercent: 5,
    taxChargePercent: 10,
    ongkir: 10000,
  },
};

export const OverrideHemat: Story = {
  args: {
    subtotal: 120000,
    qtyIncludeJastip: 12,
    rule: { type: 'PER_UNIT', fee: 2500, minOrderQty: 1 },
    overrideFee: 20000,
    taxServicePercent: 5,
    taxChargePercent: 0,
    ongkir: 8000,
    saved: true,
  },
};

export const TanpaAturan: Story = {
  args: {
    subtotal: 50000,
    qtyIncludeJastip: 0,
    rule: null,
    overrideFee: null,
    taxServicePercent: 0,
    taxChargePercent: 0,
    ongkir: 0,
  },
};
