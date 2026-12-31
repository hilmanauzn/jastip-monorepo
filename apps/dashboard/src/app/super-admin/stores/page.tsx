'use client';

import { useState } from 'react';
import { useSuperStoreAction, useSuperStores } from '@jastip/api-client';
import { btnDanger, btnPrimary, ErrorText, inputClass, labelClass, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function SuperAdminStoresPage() {
  const stores = useSuperStores();
  const action = useSuperStoreAction();
  const [form, setForm] = useState({ name: '', slug: '', description: '', address: '', imageUrl: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await action.mutateAsync({
        type: 'create',
        data: {
          name: form.name.trim(),
          slug: form.slug.trim().toLowerCase(),
          description: form.description.trim() || undefined,
          address: form.address.trim() || undefined,
          imageUrl: form.imageUrl.trim() || undefined,
        },
      });
      setSuccess('Toko global dibuat');
      setForm({ name: '', slug: '', description: '', address: '', imageUrl: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat Toko');
    }
  }

  async function deactivate(id: string) {
    setError('');
    setSuccess('');
    try {
      await action.mutateAsync({ type: 'deactivate', id });
      setSuccess('Toko dinonaktifkan; menu globalnya tersembunyi dari katalog publik tenant');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menonaktifkan Toko');
    }
  }

  return (
    <RequireRole role="super">
      <Shell role="super" title="Toko Global">
        {error ? <ErrorText message={error} /> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">Buat Toko</h2>
            <form onSubmit={submit} className="space-y-2">
              <div>
                <label htmlFor="s-name" className={labelClass}>Nama Toko</label>
                <input id="s-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="s-slug" className={labelClass}>Slug</label>
                <input id="s-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="nama-toko" className={inputClass} required />
              </div>
              <div>
                <label htmlFor="s-address" className={labelClass}>Alamat (opsional)</label>
                <input id="s-address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="s-image" className={labelClass}>URL gambar (opsional)</label>
                <input id="s-image" value={form.imageUrl} onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="s-desc" className={labelClass}>Deskripsi (opsional)</label>
                <textarea id="s-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full rounded-md border bg-card px-3 py-2 text-sm" />
              </div>
              <button type="submit" disabled={action.isPending} className={`${btnPrimary} w-full`}>Buat Toko</button>
            </form>
          </section>

          <section className="space-y-2 lg:col-span-2">
            {stores.isLoading ? <LoadingText /> : null}
            {stores.isError ? <ErrorText message="Gagal memuat Toko." /> : null}
            {stores.data && stores.data.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada Toko.</p> : null}
            {(stores.data || []).map((store) => (
              <article key={store.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 text-sm">
                <div>
                  <p className="font-medium">{store.name} {store.isActive ? '' : '(nonaktif)'}</p>
                  <p className="text-xs text-muted-foreground">slug {store.slug} · {store._count?.menus ?? 0} menu global</p>
                  {store.address ? <p className="text-xs text-muted-foreground">{store.address}</p> : null}
                </div>
                <button onClick={() => deactivate(store.id)} disabled={!store.isActive || action.isPending} className={btnDanger}>Nonaktifkan</button>
              </article>
            ))}
          </section>
        </div>
      </Shell>
    </RequireRole>
  );
}
