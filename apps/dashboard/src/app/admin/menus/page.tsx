'use client';

import { useMemo, useState } from 'react';
import {
  useAddTenantMenu,
  useAdminCustomMenus,
  useAdminGlobalMenus,
  useAdminTenantMenus,
  useAdminTenant,
  useCreateCustomMenu,
  useDeleteCustomMenu,
  useDeleteTenantMenu,
  useUpdateTenantMenu,
} from '@jastip/api-client';
import { btnDanger, btnPrimary, btnSecondary, ErrorText, formatRupiah, inputClass, labelClass, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

type Tab = 'etalase' | 'global' | 'custom';

export default function AdminMenusPage() {
  const [tab, setTab] = useState<Tab>('etalase');
  const tenant = useAdminTenant();
  const tenantMenus = useAdminTenantMenus();
  const [globalSearch, setGlobalSearch] = useState('');
  const globalMenus = useAdminGlobalMenus({ search: globalSearch || undefined });
  const customMenus = useAdminCustomMenus();
  const addMenu = useAddTenantMenu();
  const updateMenu = useUpdateTenantMenu();
  const deleteMenu = useDeleteTenantMenu();
  const createCustom = useCreateCustomMenu();
  const deleteCustom = useDeleteCustomMenu();

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [customForm, setCustomForm] = useState({ name: '', description: '', category: '', price: '', imageUrl: '', storeId: '' });

  const stores = useMemo(() => {
    const map = new Map<string, { id: string; name: string }>();
    for (const menu of globalMenus.data || []) {
      if (menu.store) map.set(menu.store.id, { id: menu.store.id, name: menu.store.name });
    }
    return [...map.values()];
  }, [globalMenus.data]);

  async function guard(fn: () => Promise<unknown>, okText: string) {
    setError('');
    setSuccess('');
    try {
      await fn();
      setSuccess(okText);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Aksi gagal');
    }
  }

  async function submitCustom(e: React.FormEvent) {
    e.preventDefault();
    const price = Number(customForm.price);
    if (!customForm.name.trim() || !Number.isFinite(price) || price < 0) {
      setError('Nama menu wajib dan harga minimal 0');
      return;
    }
    await guard(async () => {
      await createCustom.mutateAsync({
        name: customForm.name.trim(),
        description: customForm.description.trim() || undefined,
        category: customForm.category.trim() || undefined,
        price: Math.round(price),
        imageUrl: customForm.imageUrl.trim() || undefined,
        storeId: customForm.storeId || null,
      });
      setCustomForm({ name: '', description: '', category: '', price: '', imageUrl: '', storeId: '' });
    }, 'Menu custom dibuat dan masuk etalase');
  }

  return (
    <RequireRole role="admin">
      <Shell role="admin" title="Menu & Etalase">
        <p className="mb-3 text-sm text-muted-foreground">
          Fee jastip flat tenant saat ini: <strong>{formatRupiah(tenant.data?.jastipFeePerItem ?? 0)}</strong> per unit. Ubah di{' '}
          <a href="/admin/settings" className="text-accent-ink underline">Pengaturan</a>.
        </p>
        <div className="mb-4 flex gap-2">
          {(
            [
              ['etalase', 'Etalase Tenant'],
              ['global', 'Katalog Global'],
              ['custom', 'Menu Custom'],
            ] as Array<[Tab, string]>
          ).map(([value, label]) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              className={`min-h-[48px] rounded-md px-3 text-sm ${tab === value ? 'bg-primary text-primary-foreground' : 'border'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {error ? <ErrorText message={error} /> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}

        {tab === 'etalase' ? (
          <section className="space-y-2">
            {tenantMenus.isLoading ? <LoadingText /> : null}
            {tenantMenus.isError ? <ErrorText message="Gagal memuat etalase." /> : null}
            {tenantMenus.data && tenantMenus.data.length === 0 ? (
              <p className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">Etalase masih kosong. Tambahkan dari Katalog Global atau buat Menu Custom.</p>
            ) : null}
            {(tenantMenus.data || []).map((row) => (
              <article key={row.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3 text-sm">
                <div>
                  <p className="font-medium">{row.menu.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {row.menu.store?.name || 'Menu tenant'} · {row.menu.scope === 'TENANT_CUSTOM' ? 'Custom' : 'Global'}
                  </p>
                  <p className="mt-1">
                    Harga menu {formatRupiah(row.menu.price)} · Fee jastip {formatRupiah(row.jastipFeePerItem)} / unit
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => guard(() => updateMenu.mutateAsync({ id: row.id, data: { isAvailable: !row.isAvailable } }), 'Ketersediaan diperbarui')}
                    className={row.isAvailable ? btnSecondary : btnPrimary}
                  >
                    {row.isAvailable ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button
                    onClick={() => guard(() => deleteMenu.mutateAsync(row.id), 'Menu dihapus dari etalase')}
                    className={btnDanger}
                  >
                    Hapus dari Etalase
                  </button>
                </div>
              </article>
            ))}
          </section>
        ) : null}

        {tab === 'global' ? (
          <section>
            <input
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Cari menu global"
              className={`${inputClass} mb-3 max-w-sm`}
            />
            <div className="space-y-2">
              {(globalMenus.data || []).map((menu) => (
                <article key={menu.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3 text-sm">
                  <div>
                    <p className="font-medium">{menu.name}</p>
                    <p className="text-xs text-muted-foreground">{menu.store?.name} · {menu.category || '-'} · Harga global {formatRupiah(menu.price)} (baca saja)</p>
                  </div>
                  <button
                    onClick={() => guard(() => addMenu.mutateAsync(menu.id), `${menu.name} ditambahkan ke etalase`)}
                    className={btnPrimary}
                  >
                    Tambahkan ke Etalase
                  </button>
                </article>
              ))}
              {globalMenus.data && globalMenus.data.length === 0 ? (
                <p className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">Tidak ada menu global.</p>
              ) : null}
            </div>
          </section>
        ) : null}

        {tab === 'custom' ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-3 font-semibold">Tambah Menu Custom</h2>
              <form onSubmit={submitCustom} className="space-y-2">
                <div>
                  <label htmlFor="custom-name" className={labelClass}>Nama</label>
                  <input id="custom-name" value={customForm.name} onChange={(e) => setCustomForm({ ...customForm, name: e.target.value })} className={inputClass} required />
                </div>
                <div>
                  <label htmlFor="custom-price" className={labelClass}>Harga (Rupiah)</label>
                  <input id="custom-price" type="number" min={0} value={customForm.price} onChange={(e) => setCustomForm({ ...customForm, price: e.target.value })} className={inputClass} required />
                </div>
                <div>
                  <label htmlFor="custom-category" className={labelClass}>Kategori (opsional)</label>
                  <input id="custom-category" value={customForm.category} onChange={(e) => setCustomForm({ ...customForm, category: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="custom-store" className={labelClass}>Toko (opsional, kosong = berdiri sendiri)</label>
                  <select id="custom-store" value={customForm.storeId} onChange={(e) => setCustomForm({ ...customForm, storeId: e.target.value })} className={inputClass}>
                    <option value="">Berdiri sendiri</option>
                    {stores.map((store) => (
                      <option key={store.id} value={store.id}>{store.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="custom-image" className={labelClass}>URL gambar (opsional)</label>
                  <input id="custom-image" value={customForm.imageUrl} onChange={(e) => setCustomForm({ ...customForm, imageUrl: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label htmlFor="custom-desc" className={labelClass}>Deskripsi (opsional)</label>
                  <textarea id="custom-desc" value={customForm.description} onChange={(e) => setCustomForm({ ...customForm, description: e.target.value })} rows={2} className="w-full rounded-md border bg-card px-3 py-2 text-sm" />
                </div>
                <button type="submit" disabled={createCustom.isPending} className={`${btnPrimary} w-full`}>Tambah Menu Custom</button>
              </form>
            </section>
            <section className="space-y-2">
              <h2 className="font-semibold">Daftar Menu Custom</h2>
              {customMenus.data && customMenus.data.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada menu custom.</p> : null}
              {(customMenus.data || []).map((menu) => (
                <article key={menu.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 text-sm">
                  <div>
                    <p className="font-medium">{menu.name} {menu.isActive ? '' : '(nonaktif)'}</p>
                    <p className="text-xs text-muted-foreground">{menu.store?.name || 'Berdiri sendiri'} · {formatRupiah(menu.price)}</p>
                  </div>
                  <button
                    onClick={() => guard(() => deleteCustom.mutateAsync(menu.id), 'Menu custom dinonaktifkan')}
                    disabled={!menu.isActive}
                    className={btnDanger}
                  >
                    Nonaktifkan
                  </button>
                </article>
              ))}
            </section>
          </div>
        ) : null}
      </Shell>
    </RequireRole>
  );
}
