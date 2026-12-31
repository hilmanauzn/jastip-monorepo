'use client';

import { useState } from 'react';
import { useSuperUserAction, useSuperUsers } from '@jastip/api-client';
import { btnDanger, btnPrimary, btnSecondary, ErrorText, inputClass, labelClass, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function SuperAdminUsersPage() {
  const [search, setSearch] = useState('');
  const users = useSuperUsers({ search: search || undefined, limit: 50 });
  const action = useSuperUserAction();
  const [form, setForm] = useState({ email: '', name: '', phone: '', password: '', platformRole: 'MEMBER' as 'MEMBER' | 'SUPER_ADMIN' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (new TextEncoder().encode(form.password).length > 72) {
      setError('Password maksimal 72 byte UTF-8');
      return;
    }
    if (form.password.length < 6) {
      setError('Password minimal 6 karakter');
      return;
    }
    try {
      await action.mutateAsync({
        type: 'create',
        data: {
          email: form.email.trim(),
          name: form.name.trim(),
          phone: form.phone.trim() || undefined,
          password: form.password,
          platformRole: form.platformRole,
        },
      });
      setSuccess('Akun staff dibuat');
      setForm({ email: '', name: '', phone: '', password: '', platformRole: 'MEMBER' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal membuat akun');
    }
  }

  async function toggleStatus(id: string, current: string, emergency = false) {
    if (emergency && !window.confirm('Cabut akses akun dan lepaskan semua penugasan aktif di semua tenant? Admin tenant harus memeriksa order yang sedang diproses.')) return;
    setError('');
    setSuccess('');
    try {
      await action.mutateAsync({ type: 'update', id, data: { status: current === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE', emergency } });
      setSuccess('Status akun diperbarui');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status akun');
    }
  }

  return (
    <RequireRole role="super">
      <Shell role="super" title="Akun Staff">
        {error ? <ErrorText message={error} /> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">Buat Akun Staff</h2>
            <form onSubmit={submit} className="space-y-2">
              <div>
                <label htmlFor="u-email" className={labelClass}>Email</label>
                <input id="u-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="u-name" className={labelClass}>Nama</label>
                <input id="u-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="u-phone" className={labelClass}>Nomor HP (opsional)</label>
                <input id="u-phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="u-password" className={labelClass}>Password awal (maks. 72 byte UTF-8)</label>
                <input id="u-password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="u-role" className={labelClass}>Platform role</label>
                <select id="u-role" value={form.platformRole} onChange={(e) => setForm({ ...form, platformRole: e.target.value as 'MEMBER' | 'SUPER_ADMIN' })} className={inputClass}>
                  <option value="MEMBER">MEMBER (staff tenant)</option>
                  <option value="SUPER_ADMIN">SUPER_ADMIN</option>
                </select>
              </div>
              <button type="submit" disabled={action.isPending} className={`${btnPrimary} w-full`}>Buat Akun</button>
            </form>
          </section>

          <section className="lg:col-span-2">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama, email, HP" className={`${inputClass} mb-3 max-w-sm`} />
            {users.isLoading ? <LoadingText /> : null}
            {users.isError ? <ErrorText message="Gagal memuat user." /> : null}
            <div className="space-y-2">
              {(users.data || []).map((user) => (
                <article key={user.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 text-sm">
                  <div>
                    <p className="font-medium">{user.name} <span className="text-xs text-muted-foreground">({user.platformRole} · {user.status})</span></p>
                    <p className="text-xs text-muted-foreground">{user.email} · {user.phone || '-'} · {user.membershipCount} membership</p>
                    <p className="text-xs text-muted-foreground">User ID: <code>{user.id}</code></p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button onClick={() => toggleStatus(user.id, user.status)} disabled={action.isPending} className={user.status === 'ACTIVE' ? btnDanger : btnSecondary}>
                      {user.status === 'ACTIVE' ? 'Suspend' : 'Aktifkan'}
                    </button>
                    {user.status === 'ACTIVE' && user.platformRole === 'MEMBER' && (
                      <button onClick={() => toggleStatus(user.id, user.status, true)} disabled={action.isPending} className={btnSecondary}>
                        Cabut akses darurat
                      </button>
                    )}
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
