import type { Meta, StoryObj } from '@storybook/react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter, InteractiveCard } from './Card';

const meta: Meta<typeof Card> = {
  title: 'Components/Card',
  component: Card,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Flexible card compound component with Header, Title, Description, Content, Footer. Warm 20px radius, soft shadow, gentle hover lift.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-96">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <Card className="card-hover">
      <CardHeader>
        <CardTitle>Nasi Goreng Spesial</CardTitle>
        <CardDescription>Menu andalan toko kami</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Kategori</span>
          <span className="font-medium">Makanan Utama</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Harga</span>
          <span className="font-semibold tabular-nums text-lg">Rp 25.000</span>
        </div>
        <div className="flex justify-between text-sm">
          <span className="text-slate-500">Status</span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-success/10 text-success px-2.5 py-0.5 text-xs font-medium">Tersedia</span>
        </div>
      </CardContent>
      <CardFooter className="flex justify-end gap-2">
        <button className="btn-secondary px-4 py-2 rounded-md text-sm font-medium">Edit</button>
        <button className="btn-primary px-4 py-2 rounded-md text-sm font-medium text-white">Hapus</button>
      </CardFooter>
    </Card>
  ),
};

export const Simple: Story = {
  render: () => (
    <Card className="card-hover p-6">
      <h3 className="text-lg font-semibold text-slate-900">Total Pesanan Hari Ini</h3>
      <p className="text-3xl font-bold tabular-nums text-primary mt-2">127</p>
      <p className="text-sm text-success mt-1 flex items-center gap-1">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
        +12% dari kemarin
      </p>
    </Card>
  ),
};

export const MenuItemCard: Story = {
  render: () => (
    <Card className="card-hover p-4">
      <div className="aspect-square bg-cream-100 rounded-lg mb-3 flex items-center justify-center overflow-hidden relative">
        <svg className="h-12 w-12 text-cream-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
        <span className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-accent/10 text-accent px-2 py-1 text-xs font-medium">Jastip</span>
      </div>
      <h4 className="font-semibold text-slate-900">Nasi Goreng Spesial</h4>
      <p className="text-sm text-slate-500 mt-1 line-clamp-2">Nasi goreng dengan telur, ayam, udang, sayuran segar, dan sambal khas</p>
      <div className="flex items-center justify-between mt-3 pt-3 border-t border-cream-200">
        <span className="text-lg font-bold tabular-nums text-slate-900">Rp 25.000</span>
        <button className="btn-primary px-3 py-1.5 rounded-md text-sm font-medium text-white min-h-[40px]">+ Tambah</button>
      </div>
    </Card>
  ),
};

export const StatsCard: Story = {
  render: () => (
    <div className="grid gap-4 md:grid-cols-4 w-full max-w-5xl">
      <Card className="card-hover p-6 border-t-4 border-primary">
        <p className="text-sm text-slate-500">Pesanan Hari Ini</p>
        <p className="text-3xl font-bold tabular-nums text-slate-900 mt-1">127</p>
        <p className="text-sm text-success mt-1 flex items-center gap-1">+12% vs kemarin</p>
      </Card>
      <Card className="card-hover p-6 border-t-4 border-accent">
        <p className="text-sm text-slate-500">Pendapatan</p>
        <p className="text-3xl font-bold tabular-nums text-slate-900 mt-1">Rp 3.175.000</p>
        <p className="text-sm text-success mt-1 flex items-center gap-1">+18% vs kemarin</p>
      </Card>
      <Card className="card-hover p-6 border-t-4 border-success">
        <p className="text-sm text-slate-500">Pelanggan Baru</p>
        <p className="text-3xl font-bold tabular-nums text-slate-900 mt-1">23</p>
        <p className="text-sm text-success mt-1 flex items-center gap-1">+5% vs kemarin</p>
      </Card>
      <Card className="card-hover p-6 border-t-4 border-warning">
        <p className="text-sm text-slate-500">Jastip Fee</p>
        <p className="text-3xl font-bold tabular-nums text-slate-900 mt-1">Rp 312.000</p>
        <p className="text-sm text-warning mt-1 flex items-center gap-1">+8% vs kemarin</p>
      </Card>
    </div>
  ),
};

export const EmptyStateCard: Story = {
  render: () => (
    <Card className="p-12 text-center border-2 border-dashed border-cream-300">
      <svg className="mx-auto h-16 w-16 text-cream-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
      <h3 className="mt-4 text-lg font-semibold text-slate-900">Belum ada menu</h3>
      <p className="mt-2 text-slate-500">Yuk tambah menu pertama toko Anda — pelanggan sudah menunggu!</p>
      <button className="btn-primary mt-6 px-6 py-3 rounded-md font-medium text-white">Tambah Menu Pertama</button>
    </Card>
  ),
};

export const HoverLiftDemo: Story = {
  render: () => (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Hover kartu di bawah untuk melihat lift effect (-translate-y-0.5 + shadow-warm-md):</p>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-cream-200 bg-white shadow-warm-sm p-6 border-t-4 border-primary card-hover transition-spring duration-200 hover:shadow-warm-md hover:-translate-y-0.5 cursor-pointer">
          <p className="text-sm text-slate-500">border-t-4 border-primary</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">Kartu 1</p>
          <p className="text-sm text-slate-500 mt-2">radius-xl (20px), shadow-warm-sm</p>
        </div>
        <div className="rounded-xl border border-cream-200 bg-white shadow-warm-sm p-6 border-t-4 border-accent card-hover transition-spring duration-200 hover:shadow-warm-md hover:-translate-y-0.5 cursor-pointer">
          <p className="text-sm text-slate-500">border-t-4 border-accent</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">Kartu 2</p>
          <p className="text-sm text-slate-500 mt-2">hover: -translate-y-0.5 + shadow-warm-md</p>
        </div>
        <div className="rounded-xl border border-cream-200 bg-white shadow-warm-sm p-6 border-t-4 border-success card-hover transition-spring duration-200 hover:shadow-warm-md hover:-translate-y-0.5 cursor-pointer">
          <p className="text-sm text-slate-500">border-t-4 border-success</p>
          <p className="text-2xl font-bold text-slate-900 mt-1">Kartu 3</p>
          <p className="text-sm text-slate-500 mt-2">spring transition (200ms)</p>
        </div>
      </div>
    </div>
  ),
};

export const RadiusDemo: Story = {
  render: () => (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Radius scale: md=10px, xl=20px (default Card), 2xl=28px (Modal):</p>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="p-6 rounded-md bg-white border border-cream-200">
          <p className="font-medium">rounded-md (10px)</p>
          <p className="text-sm text-slate-500 mt-1">Button default, Input, Select</p>
        </div>
        <div className="p-6 rounded-xl border border-cream-200 bg-white shadow-warm-sm">
          <p className="font-medium">rounded-xl (20px) — Card default</p>
          <p className="text-sm text-slate-500 mt-1">Card, StatCard, InteractiveCard</p>
        </div>
        <div className="p-6 rounded-2xl bg-white border border-cream-200">
          <p className="font-medium">rounded-2xl (28px)</p>
          <p className="text-sm text-slate-500 mt-1">Modal, Dialog, ConfirmDialog</p>
        </div>
      </div>
    </div>
  ),
};

export const ShadowDemo: Story = {
  render: () => (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Warm shadows (bukan cold gray):</p>
      <div className="grid gap-4 md:grid-cols-3">
        <div className="p-6 rounded-xl border border-cream-200 bg-white shadow-warm-sm">
          <p className="font-medium">shadow-warm-sm</p>
          <p className="text-sm text-slate-500 mt-1">Card default</p>
        </div>
        <div className="p-6 rounded-xl border border-cream-200 bg-white shadow-warm-sm card-hover transition-spring duration-200 hover:shadow-warm-md hover:-translate-y-0.5 cursor-pointer">
          <p className="font-medium">hover: shadow-warm-md</p>
          <p className="text-sm text-slate-500 mt-1">Card hover lift</p>
        </div>
        <div className="p-6 rounded-2xl bg-white shadow-warm-lg border border-cream-200">
          <p className="font-medium">shadow-warm-lg</p>
          <p className="text-sm text-slate-500 mt-1">Modal backdrop</p>
        </div>
      </div>
    </div>
  ),
};

export const InteractiveCardDemo: Story = {
  render: () => (
    <InteractiveCard className="p-6">
      <h3 className="font-semibold text-slate-900">InteractiveCard Component</h3>
      <p className="mt-2 text-sm text-slate-500">Gunakan component InteractiveCard untuk card yang clickable dengan hover lift otomatis</p>
      <div className="mt-4 flex gap-2">
        <button className="btn-primary px-4 py-2 rounded-md text-sm font-medium text-white">Aksi Utama</button>
        <button className="btn-secondary px-4 py-2 rounded-md text-sm font-medium">Aksi Sekunder</button>
      </div>
    </InteractiveCard>
  ),
};