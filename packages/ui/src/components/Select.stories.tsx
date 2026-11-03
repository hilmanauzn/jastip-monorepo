import type { Meta, StoryObj } from '@storybook/react';
import { Select } from './Select';

const meta: Meta<typeof Select> = {
  title: 'Components/Select',
  component: Select,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Native select with label, error, helper text. 48px height, warm focus ring, searchable dropdown for many options.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    error: { control: 'text' },
    helperText: { control: 'text' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const categories = [
  { value: '', label: 'Pilih kategori' },
  { value: 'makanan', label: 'Makanan Utama' },
  { value: 'minuman', label: 'Minuman' },
  { value: 'snack', label: 'Snack & Cemilan' },
  { value: 'dessert', label: 'Dessert' },
];

const restaurants = [
  { value: '', label: 'Pilih restoran' },
  { value: 'rest1', label: 'Warung Bu Siti' },
  { value: 'rest2', label: 'RM Padang Sederhana' },
  { value: 'rest3', label: 'Bakso Pak Joko' },
  { value: 'rest4', label: 'Sate Kambing Bang Udin' },
  { value: 'rest5', label: 'Nasi Goreng Pak Budi' },
];

export const Default: Story = {
  args: {
    label: 'Kategori Menu',
    placeholder: 'Pilih kategori',
    options: categories,
  },
};

export const WithHelper: Story = {
  args: {
    label: 'Restoran',
    placeholder: 'Pilih restoran',
    options: restaurants,
    helperText: 'Menu akan difilter berdasarkan restoran yang dipilih',
  },
};

export const WithError: Story = {
  args: {
    label: 'Kategori',
    placeholder: 'Pilih kategori',
    options: categories,
    value: '',
    required: true,
    error: 'Kategori wajib dipilih',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Non-Aktif',
    placeholder: 'Tidak bisa dipilih',
    options: categories,
    disabled: true,
  },
};

export const ManyOptions: Story = {
  args: {
    label: 'Restoran (banyak opsi)',
    placeholder: 'Cari restoran...',
    options: [
      { value: '', label: 'Pilih restoran' },
      ...Array.from({ length: 20 }, (_, i) => ({
        value: `rest${i + 1}`,
        label: `Restoran ${i + 1}`,
      })),
    ],
  },
};

export const FormExample: Story = {
  render: () => (
    <div className="w-full max-w-md space-y-6">
      <Select label="Kategori" placeholder="Pilih kategori" options={categories} required />
      <Select label="Restoran" placeholder="Pilih restoran" options={restaurants} helperText="Opsional: filter menu per restoran" />
      <Select label="Status" placeholder="Pilih status" options={[
        { value: '', label: 'Semua' },
        { value: 'available', label: 'Tersedia' },
        { value: 'unavailable', label: 'Tidak Tersedia' },
      ]} />
    </div>
  ),
};

export const FocusRingDemo: Story = {
  render: () => (
    <div className="w-full max-w-md space-y-6">
      <p className="text-sm text-slate-500">Gunakan Tab untuk melihat warm focus ring (teal primary):</p>
      <Select label="Default" placeholder="Pilih" options={categories} />
      <Select label="Error" placeholder="Error" options={categories} error="Wajib dipilih" />
      <Select label="Disabled" placeholder="Tidak bisa" options={categories} disabled />
    </div>
  ),
};

export const SizeDemo: Story = {
  render: () => (
    <div className="w-full max-w-md space-y-6">
      <p className="text-sm text-slate-500">Ukuran: sm (h-10), md (h-12), lg (h-14):</p>
      <Select label="Small" size="sm" placeholder="Pilih" options={categories} />
      <Select label="Medium (Default)" size="md" placeholder="Pilih" options={categories} />
      <Select label="Large" size="lg" placeholder="Pilih" options={categories} />
    </div>
  ),
};

export const CustomArrowDemo: Story = {
  render: () => (
    <div className="w-full max-w-md space-y-6">
      <p className="text-sm text-slate-500">Custom dropdown arrow (SVG, stroke-2, round caps):</p>
      <Select label="Default Arrow" placeholder="Pilih kategori" options={categories} />
      <Select label="With Many Options" placeholder="Cari restoran..." options={restaurants} />
    </div>
  ),
};