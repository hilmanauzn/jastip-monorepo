import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import { CategoryTabs, type CategoryTab } from './CategoryTabs';

const meta: Meta<typeof CategoryTabs> = {
  title: 'Components/CategoryTabs',
  component: CategoryTabs,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Tab kategori horizontal yang dapat digulir untuk layar pemesanan POS. Tab aktif otomatis digulir ke tengah.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const categories: CategoryTab[] = [
  { id: 'semua', label: 'Semua', count: 24 },
  { id: 'makanan', label: 'Makanan', count: 12 },
  { id: 'minuman', label: 'Minuman', count: 6 },
  { id: 'snack', label: 'Snack', count: 4 },
  { id: 'dessert', label: 'Dessert', count: 2 },
];

const manyCategories: CategoryTab[] = [
  ...categories,
  { id: 'nasi', label: 'Nasi & Mie', count: 8 },
  { id: 'bakso', label: 'Bakso & Soto', count: 5 },
  { id: 'sate', label: 'Sate', count: 3 },
  { id: 'kopi', label: 'Kopi', count: 7 },
  { id: 'teh', label: 'Teh', count: 5 },
  { id: 'jus', label: 'Jus Buah', count: 4 },
  { id: 'roti', label: 'Roti', count: 3 },
];

function CategoryTabsDemo({
  items,
  initialValue,
  showCounts = true,
}: {
  items: CategoryTab[];
  initialValue: string;
  showCounts?: boolean;
}) {
  const [value, setValue] = React.useState(initialValue);

  return (
    <div className="w-[420px] max-w-full">
      <CategoryTabs
        categories={items}
        value={value}
        onChange={setValue}
        showCounts={showCounts}
      />
      <p className="mt-2 text-sm text-muted-foreground">
        Kategori aktif: <span className="font-medium text-foreground">{value}</span>
      </p>
    </div>
  );
}

export const Default: Story = {
  render: () => <CategoryTabsDemo items={categories} initialValue="makanan" />,
};

export const WithoutCounts: Story = {
  render: () => (
    <CategoryTabsDemo items={categories} initialValue="minuman" showCounts={false} />
  ),
};

export const ManyCategories: Story = {
  render: () => <CategoryTabsDemo items={manyCategories} initialValue="kopi" />,
};
