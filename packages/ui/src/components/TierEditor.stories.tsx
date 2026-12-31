import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { TierEditor, type JastipTier, type TierEditorProps } from './TierEditor';

const meta: Meta<typeof TierEditor> = {
  title: 'Components/TierEditor',
  component: TierEditor,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Editor tier biaya jastip bertingkat. Setiap baris mengatur jumlah minimal, maksimal (kosongkan untuk tanpa batas), dan biaya jastip.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

type DemoProps = Omit<TierEditorProps, 'value' | 'onChange'> & {
  initialTiers: JastipTier[];
};

function TierEditorDemo({ initialTiers, ...rest }: DemoProps) {
  const [tiers, setTiers] = useState<JastipTier[]>(initialTiers);
  return (
    <div className="max-w-3xl">
      <TierEditor {...rest} value={tiers} onChange={setTiers} />
    </div>
  );
}

export const Default: Story = {
  render: () => (
    <TierEditorDemo
      initialTiers={[
        { id: 'tier-1', minQty: 1, maxQty: 5, fee: 2000 },
        { id: 'tier-2', minQty: 6, maxQty: 10, fee: 1500 },
        { id: 'tier-3', minQty: 11, maxQty: null, fee: 1000 },
      ]}
      helperText="Kosongkan kolom maksimal jika tier berlaku tanpa batas."
    />
  ),
};

export const InvalidRows: Story = {
  render: () => (
    <TierEditorDemo
      initialTiers={[
        { id: 'tier-1', minQty: 5, maxQty: 10, fee: 2000 },
        { id: 'tier-2', minQty: 8, maxQty: 8, fee: -500 },
      ]}
      label="Tier biaya jastip"
      error="Periksa kembali isian tier yang ditandai."
    />
  ),
};

export const Empty: Story = {
  render: () => (
    <TierEditorDemo
      initialTiers={[]}
      helperText="Tambahkan tier pertama untuk mulai mengatur biaya bertingkat."
    />
  ),
};
