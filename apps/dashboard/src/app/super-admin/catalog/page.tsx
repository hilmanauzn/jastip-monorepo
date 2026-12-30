'use client';

import { useState } from 'react';
import { useSuperMenuAction, useSuperMenus, useSuperStores } from '@jastip/api-client';
import { btnDanger, btnPrimary, ErrorText, formatRupiah, inputClass, labelClass, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function SuperAdminCatalogPage() {
  const stores = useSuperStores();
  const [search, setSearch] = useState('');
  const [storeFilter, setStoreFilter] = useState('');
  const menus = useSuperMenus({ search: search || undefined, storeId: storeFilter || undefined });
  const action = useSuperMenuAction();
  const [form, setForm] = useState({ storeId: '', name: '', category: '', price: '', description: '', imageUrl: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const activeStores = (stores.data || []).filter((store) => store.isActive);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    const price = Number(form.price);
    if (!form.storeId) {
      setError('Toko wajib dipilih');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setError('Harga minimal 0');
      return;
    }
    try {
      await action.mutateAsync({
        type: 'create',
        data: {
          storeId: form.storeId,
          name: form.name.trim(),
          category: form.category.trim() || undefined,
          description: form.description.trim() || undefined,
          imageUrl: form.imageUrl.trim() || undefined,
          price: Math.round(price),
        },
      });
      setSuccess('Menu global dibuat');
      setForm({ storeId: form.storeId, name: '', category: '', price: '', description: '', imageUrl: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat menu global');
    }
  }

  async function deactivate(id: string) {
    setError('');
    setSuccess('');
    try {
      await action.mutateAsync({ type: 'deactivate', id });
      setSuccess('Menu global dinonaktifkan');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menonaktifkan menu');
    }
  }

  return (
    <RequireRole role="super">
      <Shell role="super" title="Katalog Menu Global">
        {error ? <ErrorText message={error} /> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">Buat Menu Global</h2>
            <p className="mb-2 text-xs text-muted-foreground">Harga di sini adalah harga katalog. Tenant menambah margin lewat fee jastip.</p>
            <form onSubmit={submit} className="space-y-2">
              <div>
                <label htmlFor="m-store" className={labelClass}>Toko</label>
                <select id="m-store" value={form.storeId} onChange={(e) => setForm({ ...form, storeId: e.target.value })} className={inputClass} required>
                  <option value="">Pilih Toko</option>
                  {activeStores.map((store) => (
                    <option key={store.id} value={store.id}>{store.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="m-name" className={labelClass}>Nama menu</label>
                <input id="m-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="m-price" className={labelClass}>Harga (Rupiah)</label>
                <input id="m-price" type="number" min={0} value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="m-category" className={labelClass}>Kategori (opsional)</label>
                <input id="m-category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="m-image" className={labelClass}>URL gambar (opsional)</label>
                <input id="m-image" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="m-desc" className={labelClass}>Deskripsi (opsional)</label>
                <textarea id="m-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full rounded-md border bg-card px-3 py-2 text-sm" />
              </div>
              <button type="submit" disabled={action.isPending} className={`${btnPrimary} w-full`}>Buat Menu Global</button>
            </form>
          </section>

          <section className="lg:col-span-2">
            <div className="mb-3 flex flex-wrap gap-2">
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari menu global" className={`${inputClass} max-w-xs`} />
              <select value={storeFilter} onChange={(e) => setStoreFilter(e.target.value)} className={`${inputClass} max-w-xs`} aria-label="Filter Toko">
                <option value="">Semua Toko</option>
                {(stores.data || []).map((store) => (
                  <option key={store.id} value={store.id}>{store.name}</option>
                ))}
              </select>
            </div>
            {menus.isLoading ? <LoadingText /> : null}
            {menus.isError ? <ErrorText message="Gagal memuat menu global." /> : null}
            <div className="space-y-2">
              {(menus.data || []).map((menu) => (
                <article key={menu.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 text-sm">
                  <div>
                    <p className="font-medium">{menu.name} {menu.isActive ? '' : '(nonaktif)'}</p>
                    <p className="text-xs text-muted-foreground">{menu.store?.name || '-'} · {menu.category || '-'} · {formatRupiah(menu.price)}</p>
                  </div>
                  <button onClick={() => deactivate(menu.id)} disabled={!menu.isActive || action.isPending} className={btnDanger}>Nonaktifkan</button>
                </article>
              ))}
              {menus.data && menus.data.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada menu global.</p> : null}
            </div>
          </section>
        </div>
      </Shell>
    </RequireRole>
  );
}
