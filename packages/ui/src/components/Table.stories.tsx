import type { Meta, StoryObj } from '@storybook/react';
import { Table, TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption } from './Table';

const meta: Meta<typeof Table> = {
  title: 'Components/Table',
  component: Table,
  subcomponents: { TableHeader, TableBody, TableFooter, TableRow, TableHead, TableCell, TableCaption },
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Data table with comfortable 56px row height, hover lift, card view on mobile. Semantic header, sortable-ready, accessible.',
      },
    },
  },
  tags: ['autodocs'],
  decorators: [
    (Story) => (
      <div className="w-full max-w-4xl">
        <Story />
      </div>
    ),
  ],
};

export default meta;
type Story = StoryObj<typeof meta>;

const menuData = [
  { id: 'm1', name: 'Nasi Goreng Spesial', category: 'Makanan Utama', price: 25000, status: 'available', jastip: true },
  { id: 'm2', name: 'Ayam Goreng Krispi', category: 'Makanan Utama', price: 22000, status: 'available', jastip: true },
  { id: 'm3', name: 'Es Teh Manis', category: 'Minuman', price: 5000, status: 'available', jastip: false },
  { id: 'm4', name: 'Es Jeruk Peras', category: 'Minuman', price: 8000, status: 'unavailable', jastip: false },
  { id: 'm5', name: 'Pisang Goreng', category: 'Snack', price: 10000, status: 'available', jastip: true },
  { id: 'm6', name: 'Pudding Coklat', category: 'Dessert', price: 12000, status: 'available', jastip: false },
];

const formatCurrency = (amount: number) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);

const MenuRows = () => menuData.map((item) => (
  <TableRow key={item.id} className="card-hover">
    <TableCell className="font-medium">{item.name}</TableCell>
    <TableCell>
      <span className="inline-flex items-center gap-1 rounded-full bg-cream-100 text-slate-700 px-2.5 py-0.5 text-xs font-medium">{item.category}</span>
    </TableCell>
    <TableCell className="text-right font-mono tabular-nums">{formatCurrency(item.price)}</TableCell>
    <TableCell>
      {item.jastip ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 text-accent px-2 py-0.5 text-xs font-medium">Ya</span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-cream-100 text-slate-500 px-2 py-0.5 text-xs font-medium">Tidak</span>
      )}
    </TableCell>
    <TableCell>
      {item.status === 'available' ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 text-success px-2.5 py-0.5 text-xs font-medium">Tersedia</span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 text-warning px-2.5 py-0.5 text-xs font-medium">Tidak Tersedia</span>
      )}
    </TableCell>
    <TableCell className="text-right">
      <div className="flex items-center justify-end gap-1">
        <button className="p-2 text-slate-500 hover:text-primary hover:bg-cream-100 rounded-lg transition-colors" aria-label="Edit"><svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
        <button className="p-2 text-slate-500 hover:text-destructive hover:bg-error/10 rounded-lg transition-colors" aria-label="Hapus"><svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
      </div>
    </TableCell>
  </TableRow>
));

export const Default: Story = {
  render: () => (
    <Table>
      <TableCaption>Daftar Menu Toko</TableCaption>
      <TableHeader>
        <TableRow>
          <TableHead>Menu</TableHead>
          <TableHead>Kategori</TableHead>
          <TableHead className="text-right">Harga</TableHead>
          <TableHead>Jastip</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <MenuRows />
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={6} className="text-right text-sm text-slate-500">
            Menampilkan 6 dari 279 menu
          </TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  ),
};

export const OrdersTable: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>No. Pesanan</TableHead>
          <TableHead>Pelanggan</TableHead>
          <TableHead>Restoran</TableHead>
          <TableHead className="text-right">Total</TableHead>
          <TableHead>Status</TableHead>
          <TableHead>Pembayaran</TableHead>
          <TableHead className="text-right">Aksi</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <OrderRows />
      </TableBody>
    </Table>
  ),
};

const OrderRows = () => [
  { order: 'ORD-20250115-A1B2', customer: 'Budi Santoso', restaurant: 'Warung Bu Siti', total: 45000, status: 'ready', payment: 'paid' },
  { order: 'ORD-20250115-C3D4', customer: 'Siti Rahayu', restaurant: 'RM Padang', total: 78000, status: 'preparing', payment: 'unpaid' },
  { order: 'ORD-20250115-E5F6', customer: 'Ahmad Wijaya', restaurant: 'Bakso Pak Joko', total: 32000, status: 'delivered', payment: 'paid' },
].map((item, i) => (
  <TableRow key={i} className="card-hover">
    <TableCell className="font-mono tabular-nums font-medium">{item.order}</TableCell>
    <TableCell>{item.customer}</TableCell>
    <TableCell>{item.restaurant}</TableCell>
    <TableCell className="text-right font-mono tabular-nums font-medium">{formatCurrency(item.total)}</TableCell>
    <TableCell>
      {item.status === 'ready' ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 text-success px-2.5 py-0.5 text-xs font-medium">Siap</span>
      ) : item.status === 'preparing' ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 text-warning px-2.5 py-0.5 text-xs font-medium">Dimasak</span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-info/10 text-info px-2.5 py-0.5 text-xs font-medium">Selesai</span>
      )}
    </TableCell>
    <TableCell>
      {item.payment === 'paid' ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-success/10 text-success px-2.5 py-0.5 text-xs font-medium">Lunas</span>
      ) : (
        <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 text-warning px-2.5 py-0.5 text-xs font-medium">Belum Bayar</span>
      )}
    </TableCell>
    <TableCell className="text-right">
      <button className="btn-secondary px-3 py-1.5 rounded-md text-sm font-medium">Detail</button>
    </TableCell>
  </TableRow>
));

export const EmptyState: Story = {
  render: () => (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Menu</TableHead>
          <TableHead>Kategori</TableHead>
          <TableHead className="text-right">Harga</TableHead>
          <TableHead>Status</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell colSpan={4} className="py-12 text-center">
            <div className="flex flex-col items-center gap-4 text-slate-500">
              <svg className="h-12 w-12 text-cream-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
              <div>
                <p className="font-semibold text-slate-900">Belum ada menu</p>
                <p className="text-sm mt-1">Yuk tambah menu pertama toko Anda</p>
              </div>
              <button className="btn-primary px-6 py-2.5 rounded-md font-medium text-white mt-2">Tambah Menu</button>
            </div>
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  ),
};

export const MobileCardView: Story = {
  decorators: [
    (Story) => (
      <div className="w-80 max-w-sm">
        <Story />
      </div>
    ),
  ],
  render: () => (
    <div className="space-y-3">
      {menuData.map((item) => (
        <div key={item.id} className="card-hover p-4 bg-white rounded-xl border border-cream-200 shadow-warm-sm">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <h4 className="font-semibold text-slate-900">{item.name}</h4>
              <div className="flex flex-wrap gap-2 mt-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-cream-100 text-slate-700 px-2.5 py-0.5 text-xs font-medium">{item.category}</span>
                {item.jastip && <span className="inline-flex items-center gap-1 rounded-full bg-accent/10 text-accent px-2 py-0.5 text-xs font-medium">Jastip</span>}
              </div>
            </div>
            <div className="flex items-center gap-4 shrink-0">
              <span className="font-mono tabular-nums font-semibold text-lg text-slate-900">{formatCurrency(item.price)}</span>
              {item.status === 'available' ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-success/10 text-success px-2.5 py-0.5 text-xs font-medium">Tersedia</span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-warning/10 text-warning px-2.5 py-0.5 text-xs font-medium">Tidak Tersedia</span>
              )}
            </div>
          </div>
          <div className="flex items-center justify-end gap-2 mt-3 pt-3 border-t border-cream-200">
            <button className="p-2 text-slate-500 hover:text-primary hover:bg-cream-100 rounded-lg transition-colors" aria-label="Edit"><svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg></button>
            <button className="p-2 text-slate-500 hover:text-destructive hover:bg-error/10 rounded-lg transition-colors" aria-label="Hapus"><svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-4v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg></button>
          </div>
        </div>
      ))}
    </div>
  ),
};