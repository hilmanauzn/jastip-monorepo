import type { Meta, StoryObj } from '@storybook/react';
import * as React from 'react';
import {
  OrderItemRepeater,
  type RepeaterMenuItem,
  type RepeaterOrderItem,
} from './OrderItemRepeater';

const meta: Meta<typeof OrderItemRepeater> = {
  title: 'Components/OrderItemRepeater',
  component: OrderItemRepeater,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Daftar item pesanan yang dikelompokkan per restoran. Mendukung pencarian menu, tambah item, ubah jumlah, urutkan ulang dengan drag atau tombol, dan hapus item.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const menuItems: RepeaterMenuItem[] = [
  {
    id: 'm1',
    name: 'Nasi Goreng Spesial',
    price: 18000,
    category: 'Makanan',
    restaurantId: 'rest-1',
    restaurantName: 'Warung Bu Siti',
  },
  {
    id: 'm2',
    name: 'Mie Goreng',
    price: 15000,
    category: 'Makanan',
    restaurantId: 'rest-1',
    restaurantName: 'Warung Bu Siti',
  },
  {
    id: 'm3',
    name: 'Es Teh Manis',
    price: 4000,
    category: 'Minuman',
    restaurantId: 'rest-1',
    restaurantName: 'Warung Bu Siti',
  },
  {
    id: 'm4',
    name: 'Bakso Urat',
    price: 20000,
    category: 'Makanan',
    restaurantId: 'rest-2',
    restaurantName: 'Bakso Pak Joko',
  },
  {
    id: 'm5',
    name: 'Es Jeruk',
    price: 6000,
    category: 'Minuman',
    restaurantId: 'rest-2',
    restaurantName: 'Bakso Pak Joko',
  },
  {
    id: 'm6',
    name: 'Sate Ayam',
    price: 30000,
    category: 'Lauk',
    restaurantId: 'rest-3',
    restaurantName: 'Sate Kambing Bang Udin',
  },
];

const initialItems: RepeaterOrderItem[] = [
  {
    id: 'm1-1',
    menuItemId: 'm1',
    name: 'Nasi Goreng Spesial',
    price: 18000,
    quantity: 2,
    restaurantId: 'rest-1',
    restaurantName: 'Warung Bu Siti',
    category: 'Makanan',
  },
  {
    id: 'm3-1',
    menuItemId: 'm3',
    name: 'Es Teh Manis',
    price: 4000,
    quantity: 1,
    restaurantId: 'rest-1',
    restaurantName: 'Warung Bu Siti',
    category: 'Minuman',
  },
  {
    id: 'm4-1',
    menuItemId: 'm4',
    name: 'Bakso Urat',
    price: 20000,
    quantity: 1,
    restaurantId: 'rest-2',
    restaurantName: 'Bakso Pak Joko',
    category: 'Makanan',
  },
];

function RepeaterDemo({
  initial = [],
  items,
  disabled = false,
}: {
  initial?: RepeaterOrderItem[];
  items?: RepeaterMenuItem[];
  disabled?: boolean;
}) {
  const [value, setValue] = React.useState<RepeaterOrderItem[]>(initial);

  return (
    <div className="w-[560px] max-w-full">
      <OrderItemRepeater
        value={value}
        onChange={setValue}
        menuItems={items}
        disabled={disabled}
      />
    </div>
  );
}

export const Default: Story = {
  render: () => <RepeaterDemo initial={initialItems} items={menuItems} />,
};

export const WithoutMenuSearch: Story = {
  render: () => <RepeaterDemo initial={initialItems} />,
};

export const Empty: Story = {
  render: () => <RepeaterDemo initial={[]} items={menuItems} />,
};

export const Disabled: Story = {
  render: () => <RepeaterDemo initial={initialItems} items={menuItems} disabled />,
};
