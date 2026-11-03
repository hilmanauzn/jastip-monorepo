import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';
import { Modal, Dialog, ConfirmDialog } from './Modal';
import { Button } from './Button';
import { Input } from './Input';

const meta: Meta<typeof Modal> = {
  title: 'Components/Modal',
  component: Modal,
  parameters: {
    layout: 'centered',
    docs: {
      description: {
        component: 'Accessible modal dialog with 28px radius, spring animation, focus trap, ESC to close, click overlay to close.',
      },
    },
  },
  tags: ['autodocs'],
  argTypes: {
    open: { control: 'boolean' },
    size: { control: 'select', options: ['sm', 'md', 'lg', 'xl', 'full'] },
    showClose: { control: 'boolean' },
  },
};

export default meta;
type Story = StoryObj<typeof meta>;

const ModalDemo = ({ children, ...props }: Omit<React.ComponentProps<typeof Modal>, 'open' | 'onOpenChange'>) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button onClick={() => setIsOpen(true)}>Open Modal</Button>
      <Modal open={isOpen} onOpenChange={setIsOpen} {...props}>
        {children}
      </Modal>
    </>
  );
};

export const Default: Story = {
  render: () => (
    <ModalDemo size="md" title="Konfirmasi Hapus" description="Apakah Anda yakin ingin menghapus menu ini? Tindakan ini tidak dapat dibatalkan.">
      <div className="flex flex-col gap-3 p-6 pt-0">
        <Button variant="secondary">Batal</Button>
        <Button variant="destructive">Hapus</Button>
      </div>
    </ModalDemo>
  ),
};

export const FormModal: Story = {
  render: () => (
    <ModalDemo size="lg" title="Tambah Menu Baru" description="Isi detail menu yang ingin ditambahkan ke toko.">
      <div className="space-y-4 px-6 pb-6">
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">Nama Menu</label>
          <Input placeholder="Contoh: Nasi Goreng Spesial" />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">Harga</label>
          <Input type="number" placeholder="25000" />
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-700">Kategori</label>
          <select className="w-full h-12 px-4 pr-12 text-base rounded-md border border-cream-300 bg-white focus:ring-2 focus:ring-primary/20 focus:border-primary">
            <option>Makanan Utama</option>
            <option>Minuman</option>
            <option>Snack</option>
            <option>Dessert</option>
          </select>
        </div>
        <div className="flex justify-end gap-2 pt-4 border-t border-cream-200">
          <Button variant="secondary">Batal</Button>
          <Button variant="default">Simpan Menu</Button>
        </div>
      </div>
    </ModalDemo>
  ),
};

export const LargeModal: Story = {
  render: () => (
    <ModalDemo size="xl" title="Detail Pesanan #ORD-20250115-A1B2" description="Pelanggan: Budi Santoso • Warung Bu Siti • 15 Jan 2025, 14:30">
      <div className="px-6 pb-4 space-y-4 border-t border-cream-200 pt-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-500">Status</label>
            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 text-success px-3 py-1 text-sm font-medium">Siap Diantar</span>
          </div>
          <div className="space-y-2">
            <label className="block text-sm font-medium text-slate-500">Pembayaran</label>
            <span className="inline-flex items-center gap-1 rounded-full bg-success/10 text-success px-3 py-1 text-sm font-medium">Lunas</span>
          </div>
        </div>
        <div className="space-y-2">
          <label className="block text-sm font-medium text-slate-500">Catatan</label>
          <p className="text-slate-700">Tolong tambah sambal extra, terima kasih!</p>
        </div>
        <div className="border-t border-cream-200 pt-4">
          <div className="flex justify-between font-semibold text-lg">
            <span>Total</span>
            <span className="font-mono tabular-nums">Rp 45.000</span>
          </div>
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="secondary">Tutup</Button>
          <Button variant="default">Cetak Struk</Button>
        </div>
      </div>
    </ModalDemo>
  ),
};

export const DeleteConfirmModal: Story = {
  render: () => (
    <ModalDemo size="md" title="Hapus Toko?" showClose={false}>
      <div className="p-6 text-center">
        <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-error/10 flex items-center justify-center">
          <svg className="h-8 w-8 text-error" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
        </div>
        <p className="mt-2 text-slate-600">Tindakan ini akan menghapus semua menu, pesanan, dan data pelanggan. Tidak dapat dibatalkan.</p>
        <p className="mt-2 text-sm text-error font-medium">Ketik nama toko untuk konfirmasi</p>
        <Input placeholder="Nama toko" className="max-w-xs mx-auto mt-4" />
        <div className="flex justify-center gap-3 mt-6">
          <Button variant="secondary">Batal</Button>
          <Button variant="destructive" disabled>Hapus Permanen</Button>
        </div>
      </div>
    </ModalDemo>
  ),
};

export const DialogExample: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-500">Dialog is a controlled variant of Modal with simpler API:</p>
        <Button onClick={() => setIsOpen(true)}>Open Dialog</Button>
        <Dialog open={isOpen} onClose={() => setIsOpen(false)} title="Dialog Example" description="This uses the Dialog component which just needs open/onClose">
          <div className="flex justify-end gap-2 p-6 pt-0">
            <Button variant="secondary" onClick={() => setIsOpen(false)}>Cancel</Button>
            <Button variant="default" onClick={() => setIsOpen(false)}>Confirm</Button>
          </div>
        </Dialog>
      </div>
    );
  },
};

export const ConfirmDialogExample: Story = {
  render: () => {
    const [isOpen, setIsOpen] = useState(false);
    return (
      <div className="space-y-4">
        <p className="text-sm text-slate-500">Pre-built confirmation dialog:</p>
        <Button variant="destructive" onClick={() => setIsOpen(true)}>Delete Item</Button>
        <ConfirmDialog
          open={isOpen}
          onClose={() => setIsOpen(false)}
          onConfirm={() => setIsOpen(false)}
          title="Hapus Menu?"
          message="Apakah Anda yakin ingin menghapus 'Nasi Goreng Spesial'? Data yang dihapus tidak dapat dikembalikan."
          confirmText="Ya, Hapus"
          cancelText="Batal"
          variant="destructive"
        />
      </div>
    );
  },
};