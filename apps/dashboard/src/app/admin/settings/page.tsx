'use client';

import { useEffect, useState } from 'react';
import { useAdminTenant, useUpdateAdminTenant } from '@jastip/api-client';
import { btnPrimary, ErrorText, inputClass, labelClass, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function AdminSettingsPage() {
  const tenant = useAdminTenant();
  const update = useUpdateAdminTenant();
  const [form, setForm] = useState({
    name: '',
    description: '',
    logoUrl: '',
    primaryColor: '#0f766e',
    contactWhatsapp: '',
    jastipFeePerItem: '0',
    allowManualAssign: true,
    allowPoolClaim: true,
  });
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (tenant.data && !loaded) {
      setForm({
        name: tenant.data.name,
        description: tenant.data.description || '',
        logoUrl: tenant.data.logoUrl || '',
        primaryColor: tenant.data.primaryColor || '#0f766e',
        contactWhatsapp: tenant.data.contactWhatsapp || '',
        jastipFeePerItem: String(tenant.data.jastipFeePerItem),
        allowManualAssign: tenant.data.allowManualAssign,
        allowPoolClaim: tenant.data.allowPoolClaim,
      });
      setLoaded(true);
    }
  }, [tenant.data, loaded]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    const fee = Number(form.jastipFeePerItem);
    if (!form.name.trim() || form.name.trim().length < 2) {
      setError('Nama brand wajib diisi');
      return;
    }
    if (!Number.isFinite(fee) || fee < 0) {
      setError('Fee jastip minimal 0');
      return;
    }
    if (!/^#[0-9a-fA-F]{6}$/.test(form.primaryColor)) {
      setError('Warna utama harus format hex #RRGGBB');
      return;
    }
    try {
      await update.mutateAsync({
        name: form.name.trim(),
        description: form.description.trim() || null,
        logoUrl: form.logoUrl.trim() || null,
        primaryColor: form.primaryColor,
        contactWhatsapp: form.contactWhatsapp.trim() || null,
        jastipFeePerItem: Math.round(fee),
        allowManualAssign: form.allowManualAssign,
        allowPoolClaim: form.allowPoolClaim,
      });
      setSuccess('Pengaturan tenant disimpan');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan');
    }
  }

  return (
    <RequireRole role="admin">
      <Shell role="admin" title="Pengaturan Tenant">
        {tenant.isLoading ? <LoadingText /> : null}
        {error ? <ErrorText message={error} /> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}
        {tenant.data ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-4 lg:col-span-2">
              <h2 className="font-semibold">Profil & Branding</h2>
              <div>
                <label htmlFor="name" className={labelClass}>Nama brand</label>
                <input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="description" className={labelClass}>Deskripsi storefront</label>
                <textarea id="description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={3} className="w-full rounded-md border bg-card px-3 py-2 text-sm" />
              </div>
              <div>
                <label htmlFor="logo" className={labelClass}>URL logo</label>
                <input id="logo" value={form.logoUrl} onChange={(e) => setForm({ ...form, logoUrl: e.target.value })} className={inputClass} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="color" className={labelClass}>Warna utama (hex)</label>
                  <input id="color" value={form.primaryColor} onChange={(e) => setForm({ ...form, primaryColor: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="wa" className={labelClass}>Kontak WhatsApp</label>
                  <input id="wa" value={form.contactWhatsapp} onChange={(e) => setForm({ ...form, contactWhatsapp: e.target.value })} placeholder="08123456789" className={inputClass} />
                </div>
              </div>
              <div>
                <label htmlFor="fee" className={labelClass}>Fee jastip flat per item (Rupiah)</label>
                <input id="fee" type="number" min={0} value={form.jastipFeePerItem} onChange={(e) => setForm({ ...form, jastipFeePerItem: e.target.value })} className={inputClass} required />
                <p className="mt-1 text-xs text-muted-foreground">Satu nilai untuk semua menu tenant. Perubahan tidak mengubah order lama.</p>
              </div>
              <div className="space-y-2">
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.allowManualAssign} onChange={(e) => setForm({ ...form, allowManualAssign: e.target.checked })} />
                  Izinkan Admin assign manual ke Re-Jastiper
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={form.allowPoolClaim} onChange={(e) => setForm({ ...form, allowPoolClaim: e.target.checked })} />
                  Izinkan Re-Jastiper klaim dari pool
                </label>
              </div>
              <button type="submit" disabled={update.isPending} className={btnPrimary}>
                {update.isPending ? 'Menyimpan…' : 'Simpan Pengaturan'}
              </button>
            </form>

            <aside className="space-y-3 rounded-lg border bg-card p-4 text-sm">
              <h2 className="font-semibold">Domain & Subdomain</h2>
              <p className="text-muted-foreground">Slug bersifat baca saja di sini. Perubahan slug/domain dilakukan Super Admin.</p>
              <p>Slug: <code>{tenant.data.slug}</code></p>
              <div>
                <p className="font-medium">Domain aktif</p>
                <ul className="mt-1 space-y-1">
                  {(tenant.data.domains || []).map((domain) => (
                    <li key={domain.id} className="text-xs text-muted-foreground">
                      {domain.hostname} {domain.isPrimary ? '(utama)' : ''} · {domain.status}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="text-xs text-muted-foreground">Alamat storefront memakai domain utama di atas. Pastikan DNS/wildcard subdomain aktif di hosting.</p>
            </aside>
          </div>
        ) : null}
      </Shell>
    </RequireRole>
  );
}
