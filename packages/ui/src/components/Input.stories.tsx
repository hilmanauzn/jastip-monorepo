import type { Meta, StoryObj } from '@storybook/react';
import { fn } from '@storybook/test';
import { Input } from './Input';

const meta: Meta<typeof Input> = {
  title: 'Components/Input',
  component: Input,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Accessible input field with label, error state, helper text, and warm focus ring. Generous 48px height for touch-friendly interaction.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    type: { control: 'select', options: ['text', 'email', 'password', 'number', 'tel', 'url'] },
    disabled: { control: 'boolean' },
    required: { control: 'boolean' },
    error: { control: 'text', description: 'Error message (shows red border and message)' },
    helperText: { control: 'text', description: 'Helper text below input' },
    label: { control: 'text' },
    placeholder: { control: 'text' },
  },
  args: { onChange: fn() },
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  args: {
    label: 'Nama Menu',
    placeholder: 'Contoh: Nasi Goreng Spesial',
  },
};

export const WithHelper: Story = {
  args: {
    label: 'Harga',
    placeholder: '25000',
    helperText: 'Masukkan harga dalam rupiah (tanpa titik/koma)',
    type: 'number',
  },
};

export const WithError: Story = {
  args: {
    label: 'Email Toko',
    type: 'email',
    placeholder: 'toko@domain.com',
    value: 'invalid-email',
    error: 'Format email tidak valid',
  },
};

export const Disabled: Story = {
  args: {
    label: 'Non-Aktif',
    placeholder: 'Tidak bisa diubah',
    disabled: true,
  },
};

export const Required: Story = {
  args: {
    label: 'Nama Lengkap *',
    placeholder: 'Masukkan nama',
    required: true,
  },
};

export const AllTypes: Story = {
  render: () => (
    <div className="w-full max-w-md space-y-6">
      <Input label="Text" placeholder="Teks biasa" />
      <Input label="Email" type="email" placeholder="email@domain.com" />
      <Input label="Password" type="password" placeholder="••••••••" />
      <Input label="Nomor" type="number" placeholder="25000" helperText="Hanya angka" />
      <Input label="Telepon" type="tel" placeholder="0812-3456-7890" />
    </div>
  ),
};

export const FormExample: Story = {
  render: () => (
    <form className="w-full max-w-md space-y-6">
      <div className="grid gap-6 md:grid-cols-2">
        <Input label="Nama Depan" placeholder="Budi" required />
        <Input label="Nama Belakang" placeholder="Santoso" required />
      </div>
      <Input label="Email" type="email" placeholder="budi@tokoku.com" required />
      <Input label="Telepon" type="tel" placeholder="0812-3456-7890" helperText="Untuk notifikasi pesanan" />
      <Input label="Alamat" placeholder="Jl. Raya No. 123, Jakarta" />
      <div className="flex justify-end gap-3 pt-4 border-t border-cream-200">
        <button type="button" className="btn-secondary px-6 py-3 rounded-md font-medium">Batal</button>
        <button type="submit" className="btn-primary px-6 py-3 rounded-md font-medium text-white">Simpan</button>
      </div>
    </form>
  ),
};

export const FocusRingDemo: Story = {
  render: () => (
    <div className="w-full max-w-md space-y-6">
      <p className="text-sm text-slate-500">Gunakan Tab untuk melihat warm focus ring (teal primary, ring-primary/20):</p>
      <Input label="Default" placeholder="Fokus saya" />
      <Input label="Dengan Error" placeholder="Error" error="Ini error" />
      <Input label="Disabled" placeholder="Tidak bisa fokus" disabled />
    </div>
  ),
};

export const SizeDemo: Story = {
  render: () => (
    <div className="w-full max-w-md space-y-6">
      <p className="text-sm text-slate-500">Ukuran: sm (h-10), md (h-12), lg (h-14) — semua touch-friendly 48px+:</p>
      <Input label="Small" size="sm" placeholder="h-10 (40px)" />
      <Input label="Medium (Default)" size="md" placeholder="h-12 (48px)" />
      <Input label="Large" size="lg" placeholder="h-14 (56px)" />
    </div>
  ),
};

export const IconDemo: Story = {
  render: () => (
    <div className="w-full max-w-md space-y-6">
      <Input
        label="Dengan Ikon Kiri"
        placeholder="Cari menu..."
        leftIcon={<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>}
      />
      <Input
        label="Dengan Ikon Kanan"
        placeholder="Masukkan harga"
        rightIcon={<span className="text-slate-400">Rp</span>}
      />
      <Input
        label="Kedua Sisi"
        placeholder="Email"
        leftIcon={<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg>}
        rightIcon={<svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
      />
    </div>
  ),
};