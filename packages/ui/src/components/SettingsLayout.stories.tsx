import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Bell, CreditCard, Store } from 'lucide-react';
import { SettingsLayout, type SettingsSection } from './SettingsLayout';
import { Input } from './Input';

const meta: Meta<typeof SettingsLayout> = {
  title: 'Components/SettingsLayout',
  component: SettingsLayout,
  parameters: {
    layout: 'padded',
    docs: {
      description: {
        component:
          'Shell pengaturan responsif: tab vertikal di desktop, tab gulir horizontal di mobile, panel konten, dan action bar lengket dengan peringatan perubahan belum disimpan.',
      },
    },
  },
  tags: ['autodocs'],
};

export default meta;
type Story = StoryObj<typeof meta>;

function buildSettingsSections(onDirty: () => void): SettingsSection[] {
  return [
    {
      id: 'toko',
      label: 'Profil toko',
      description: 'Informasi dasar toko yang terlihat oleh pelanggan.',
      icon: <Store className="h-4 w-4" />,
      content: (
        <div className="space-y-5">
          <Input
            label="Nama toko"
            defaultValue="Jastip Barokah"
            helperText="Nama ini muncul di struk dan halaman pelanggan."
            onChange={onDirty}
          />
          <Input
            label="Nomor WhatsApp"
            defaultValue="0812-3456-7890"
            helperText="Pelanggan akan menghubungi nomor ini untuk konfirmasi."
            onChange={onDirty}
          />
        </div>
      ),
    },
    {
      id: 'pembayaran',
      label: 'Pembayaran',
      description: 'Atur rekening dan metode pembayaran yang diterima.',
      icon: <CreditCard className="h-4 w-4" />,
      content: (
        <div className="space-y-5">
          <Input
            label="Nama bank"
            defaultValue="BCA"
            onChange={onDirty}
          />
          <Input
            label="Nomor rekening"
            defaultValue="1234567890"
            helperText="Pastikan nomor rekening sudah benar sebelum menyimpan."
            onChange={onDirty}
          />
        </div>
      ),
    },
    {
      id: 'notifikasi',
      label: 'Notifikasi',
      description: 'Pilih kabar apa saja yang ingin kamu terima.',
      icon: <Bell className="h-4 w-4" />,
      content: (
        <div className="space-y-5">
          <Input
            label="Email notifikasi"
            type="email"
            defaultValue="admin@jastipbarokah.id"
            helperText="Pesanan baru dan pembayaran akan dikabarkan ke email ini."
            onChange={onDirty}
          />
        </div>
      ),
    },
  ];
}

function SettingsDemo({ failSave = false }: { failSave?: boolean }) {
  const [dirty, setDirty] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const sections = React.useMemo(() => buildSettingsSections(() => setDirty(true)), []);

  const handleSave = React.useCallback(async () => {
    setSaving(true);
    try {
      await Promise.resolve();
      if (failSave) throw new Error('Server sedang sibuk');
      setDirty(false);
    } finally {
      setSaving(false);
    }
  }, [failSave]);

  return (
    <div className="mx-auto max-w-5xl">
      <SettingsLayout
        sections={sections}
        dirty={dirty}
        saving={saving}
        onSave={handleSave}
        onReset={() => setDirty(false)}
        successMessage="Pengaturan toko sudah diperbarui."
      />
    </div>
  );
}

export const Default: Story = {
  render: () => <SettingsDemo />,
};

function ControlledSettingsDemo() {
  const [active, setActive] = React.useState('pembayaran');
  const [dirty, setDirty] = React.useState(false);
  const sections = React.useMemo(() => buildSettingsSections(() => setDirty(true)), []);

  return (
    <div className="mx-auto max-w-5xl">
      <SettingsLayout
        sections={sections}
        activeSection={active}
        onSectionChange={setActive}
        dirty={dirty}
        onSave={async () => {
          await Promise.resolve();
          setDirty(false);
        }}
        onReset={() => setDirty(false)}
      />
    </div>
  );
}

export const ControlledNavigation: Story = {
  render: () => <ControlledSettingsDemo />,
};

export const SaveError: Story = {
  render: () => <SettingsDemo failSave />,
};
