'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useSuperTenantAction, useSuperTenants } from '@jastip/api-client';
import { btnDanger, btnPrimary, btnSecondary, ErrorText, inputClass, labelClass, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function SuperAdminTenantsPage() {
  const [search, setSearch] = useState('');
  const tenants = useSuperTenants({ search: search || undefined, limit: 50 });
  const action = useSuperTenantAction();
  const [form, setForm] = useState({ name: '', slug: '', description: '' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function createTenant(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const created = await action.mutateAsync({
        type: 'create',
        data: { name: form.name.trim(), slug: form.slug.trim().toLowerCase(), description: form.description.trim() || undefined },
      });
      setSuccess(`Tenant ${created.name} dibuat dengan domain ${created.domains[0]?.hostname}. Aktifkan untuk membuka storefront.`);
      setForm({ name: '', slug: '', description: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat tenant');
    }
  }

  async function setStatus(id: string, type: 'activate' | 'suspend') {
    setError('');
    setSuccess('');
    try {
      await action.mutateAsync({ type, id });
      setSuccess(type === 'activate' ? 'Tenant diaktifkan' : 'Tenant disuspend');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status tenant');
    }
  }

  return (
    <RequireRole role="super">
      <Shell role="super" title="Tenant">
        {error ? <ErrorText message={error} /> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">Buat Tenant</h2>
            <form onSubmit={createTenant} className="space-y-2">
              <div>
                <label htmlFor="t-name" className={labelClass}>Nama brand</label>
                <input id="t-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="t-slug" className={labelClass}>Slug (subdomain)</label>
                <input id="t-slug" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="contoh: jastip-bandung" className={inputClass} required />
                <p className="mt-1 text-xs text-muted-foreground">Huruf kecil, angka, tanda hubung. Domain platform dibuat otomatis.</p>
              </div>
              <div>
                <label htmlFor="t-desc" className={labelClass}>Deskripsi (opsional)</label>
                <textarea id="t-desc" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} rows={2} className="w-full rounded-md border bg-card px-3 py-2 text-sm" />
              </div>
              <button type="submit" disabled={action.isPending} className={`${btnPrimary} w-full`}>Buat Tenant</button>
            </form>
          </section>

          <section className="lg:col-span-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama atau slug tenant" className={`${inputClass} mb-3 max-w-sm`} />
            {tenants.isLoading ? <LoadingText /> : null}
            {tenants.isError ? <ErrorText message="Gagal memuat tenant." /> : null}
            <div className="space-y-2">
              {(tenants.data || []).map((tenant) => (
                <article key={tenant.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-3 text-sm">
                  <div>
                    <Link href={`/super-admin/tenants/${tenant.id}`} className="font-semibold text-accent-ink underline">{tenant.name}</Link>
                    <p className="text-xs text-muted-foreground">
                      slug {tenant.slug} · {tenant.domains.find((d) => d.isPrimary)?.hostname || '-'} · {tenant.status}
                    </p>
                    <p className="text-xs text-muted-foreground">Order: {tenant.counts?.orders ?? 0} · Membership: {tenant.counts?.memberships ?? 0}</p>
                  </div>
                  <div className="flex gap-2">
                    {tenant.status === 'ACTIVE' ? (
                      <button onClick={() => setStatus(tenant.id, 'suspend')} disabled={action.isPending} className={btnDanger}>Suspend</button>
                    ) : (
                      <button onClick={() => setStatus(tenant.id, 'activate')} disabled={action.isPending} className={btnPrimary}>Aktifkan</button>
                    )}
                    <Link href={`/super-admin/tenants/${tenant.id}`} className={`${btnSecondary} inline-flex items-center`}>Detail</Link>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      </Shell>
    </RequireRole>
  );
}
