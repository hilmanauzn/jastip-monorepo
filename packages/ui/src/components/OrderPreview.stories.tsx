import type { Meta, StoryObj } from '@storybook/react';
import { OrderPreview, type OrderPreviewGroup } from './OrderPreview';

const meta: Meta<typeof OrderPreview> = {
  title: 'Components/OrderPreview',
  component: OrderPreview,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Ringkasan pesanan per restoran dengan kartu yang dapat dibuka-tutup, rincian item, biaya jastip, pajak, dan total akhir.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

const twoRestaurantGroups: OrderPreviewGroup[] = [
  {
    restaurantId: 'rest-1',
    restaurantName: 'Warung Bu Siti',
    items: [
      { id: 'i-1', name: 'Nasi Goreng Spesial', price: 18000, quantity: 2, includeJastip: true },
      { id: 'i-2', name: 'Es Teh Manis', price: 4000, quantity: 1, includeJastip: false },
    ],
    calculatedFee: 12000,
    overrideFee: 15000,
    finalFee: 15000,
    taxServicePercent: 5,
    taxChargePercent: 10,
  },
  {
    restaurantId: 'rest-2',
    restaurantName: 'Bakso Pak Joko',
    items: [
      { id: 'i-3', name: 'Bakso Urat', price: 20000, quantity: 1, includeJastip: true },
      { id: 'i-4', name: 'Es Jeruk', price: 6000, quantity: 2, includeJastip: false },
    ],
    calculatedFee: 6000,
    finalFee: 6000,
    taxServicePercent: 5,
    taxChargePercent: 0,
  },
];

const singleGroup: OrderPreviewGroup[] = [
  {
    restaurantId: 'rest-1',
    restaurantName: 'Warung Bu Siti',
    items: [
      { id: 'i-1', name: 'Mie Goreng', price: 15000, quantity: 1, includeJastip: true },
      { id: 'i-2', name: 'Nasi Uduk', price: 16000, quantity: 1, includeJastip: true },
    ],
    calculatedFee: 8000,
    finalFee: 8000,
  },
];

export const Default: Story = {
  args: {
    groups: twoRestaurantGroups,
    ongkir: 5000,
  },
};

export const SingleRestaurant: Story = {
  args: {
    groups: singleGroup,
    ongkir: 3000,
    title: 'Ringkasan Pesanan',
  },
};

export const CollapsedByDefault: Story = {
  args: {
    groups: twoRestaurantGroups,
    ongkir: 5000,
    defaultExpanded: false,
  },
};

export const Empty: Story = {
  args: {
    groups: [],
    ongkir: 0,
  },
};
