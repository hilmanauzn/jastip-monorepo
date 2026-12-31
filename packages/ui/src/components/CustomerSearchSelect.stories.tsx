import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { CustomerSearchSelect, type CustomerOption } from './CustomerSearchSelect';

const meta: Meta<typeof CustomerSearchSelect> = {
  title: 'Components/CustomerSearchSelect',
  component: CustomerSearchSelect,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component:
          'Combobox pencarian pelanggan dengan lookup nomor HP, daftar pelanggan terbaru, dan form tambah pelanggan inline.',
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

const sampleCustomers: CustomerOption[] = [
  { id: 'c1', name: 'Siti Aminah', phone: '0812-3456-7890', email: 'siti@example.com' },
  { id: 'c2', name: 'Budi Santoso', phone: '0857-1122-3344' },
  { id: 'c3', name: 'Dewi Lestari', phone: '0813-9876-5432' },
  { id: 'c4', name: 'Andi Wijaya', phone: '0821-5566-7788' },
  { id: 'c5', name: 'Rina Marlina', phone: '0878-2233-4455' },
];

interface DemoProps {
  initialValue?: CustomerOption | null;
  recentIds?: string[];
  withCreate?: boolean;
  label?: string;
  error?: string;
  helperText?: string;
  disabled?: boolean;
}

function CustomerSearchDemo({
  initialValue = null,
  recentIds,
  withCreate = true,
  label,
  error,
  helperText,
  disabled = false,
}: DemoProps) {
  const [customers, setCustomers] = React.useState<CustomerOption[]>(sampleCustomers);
  const [value, setValue] = React.useState<CustomerOption | null>(initialValue);

  const handleCreate = React.useCallback(
    async (input: { name: string; phone: string }): Promise<CustomerOption> => {
      await Promise.resolve();
      const created: CustomerOption = {
        id: `c-${Date.now()}`,
        name: input.name,
        phone: input.phone,
      };
      setCustomers((prev) => [...prev, created]);
      return created;
    },
    []
  );

  return (
    <CustomerSearchSelect
      customers={customers}
      value={value}
      onChange={setValue}
      onCreate={withCreate ? handleCreate : undefined}
      recentIds={recentIds}
      label={label}
      error={error}
      helperText={helperText}
      disabled={disabled}
    />
  );
}

export const Default: Story = {
  render: () => (
    <CustomerSearchDemo
      recentIds={['c1', 'c3']}
      label="Pelanggan"
      helperText="Cari nama atau nomor HP, atau tambah pelanggan baru langsung dari sini."
    />
  ),
};

export const SelectedCustomer: Story = {
  render: () => (
    <CustomerSearchDemo
      initialValue={sampleCustomers[1]}
      recentIds={['c1', 'c3']}
      label="Pelanggan"
      helperText="Tekan tombol silang untuk menghapus pilihan pelanggan."
    />
  ),
};

export const WithError: Story = {
  render: () => (
    <CustomerSearchDemo
      withCreate={false}
      label="Pelanggan"
      error="Pelanggan belum dipilih."
      helperText="Pilih pelanggan sebelum membuat pesanan."
    />
  ),
};
