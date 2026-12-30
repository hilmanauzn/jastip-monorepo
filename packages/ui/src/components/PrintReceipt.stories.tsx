import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { PrintReceipt } from './PrintReceipt';

const QR_DATA_URL =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Crect width='96' height='96' fill='%23ffffff'/%3E%3Crect x='8' y='8' width='24' height='24' fill='%23000000'/%3E%3Crect x='64' y='8' width='24' height='24' fill='%23000000'/%3E%3Crect x='8' y='64' width='24' height='24' fill='%23000000'/%3E%3Crect x='40' y='40' width='16' height='16' fill='%23000000'/%3E%3C/svg%3E";

const meta: Meta<typeof PrintReceipt> = {
  title: 'Components/PrintReceipt',
  component: PrintReceipt,
  tags: ['autodocs'],
  parameters: {
    layout: 'centered',
  },
  args: {
    shopName: 'Toko Makmur Jastip',
    tagline: 'Belanja mudah, harga bersahabat',
    orderNumber: 'ORD-20261230-0042',
    date: '2026-12-30T09:15:00+07:00',
    customerName: 'Siti Rahmawati',
    customerPhone: '0812-3456-7890',
    destination: 'Jl. Melati No. 12, Bandung',
    items: [
      { name: 'Nasi Goreng Spesial', quantity: 2, price: 25000, note: 'Tanpa acar' },
      { name: 'Es Teh Manis', quantity: 2, price: 8000 },
      { name: 'Keripik Singkong', quantity: 1, price: 15000 },
    ],
    subtotal: 81000,
    jastipFee: 5000,
    taxService: 2000,
    ongkir: 10000,
    grandTotal: 98000,
    paymentMethod: 'Tunai',
    paymentStatus: 'Lunas',
    notes: 'Titipkan ke pos satpam bila tidak ada orang.',
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const Wide80mm: Story = {
  args: {
    paperWidth: '80mm',
    footer: 'Terima kasih sudah jastip di Toko Makmur!',
  },
};

export const WithQrAndPrintButton: Story = {
  args: {
    qrDataUrl: QR_DATA_URL,
    showPrintButton: true,
    onPrint: fn(),
  },
};
