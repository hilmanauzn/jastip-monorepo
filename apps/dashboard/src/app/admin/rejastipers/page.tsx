'use client';

import { useState } from 'react';
import { useAddRejastiper, useAdminMembers, useUpdateMember } from '@jastip/api-client';
import { btnDanger, btnPrimary, btnSecondary, ErrorText, inputClass, labelClass, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function AdminRejastipersPage() {
  const members = useAdminMembers('RE_JASTIPER');
  const addMember = useAddRejastiper();
  const updateMember = useUpdateMember();
  const [form, setForm] = useState({ email: '', name: '', phone: '', password: '' });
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
    if (!form.email.trim()) {
      setError('Email wajib diisi');
      return;
    }
    try {
      await addMember.mutateAsync({
        email: form.email.trim(),
        name: form.name.trim() || undefined,
        phone: form.phone.trim() || undefined,
        password: form.password || undefined,
      });
      setSuccess('Re-Jastiper ditambahkan. Serahkan kredensial awal secara langsung.');
      setForm({ email: '', name: '', phone: '', password: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah Re-Jastiper');
    }
  }

  async function changeStatus(membershipId: string, status: 'ACTIVE' | 'SUSPENDED' | 'REMOVED') {
    setError('');
    setSuccess('');
    try {
      await updateMember.mutateAsync({ membershipId, status });
      setSuccess('Status membership diperbarui');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status');
    }
  }

  return (
    <RequireRole role="admin">
      <Shell role="admin" title="Re-Jastiper Tenant">
        {error ? <ErrorText message={error} /> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-1 font-semibold">Tambah / Undang Re-Jastiper</h2>
            <p className="mb-3 text-xs text-muted-foreground">
              Jika email sudah terdaftar, membership Re-Jastiper ditambahkan ke tenant ini. Jika belum, nama dan password awal wajib untuk membuat akun baru.
            </p>
            <form onSubmit={submit} className="space-y-2">
              <div>
                <label htmlFor="email" className={labelClass}>Email</label>
                <input id="email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="name" className={labelClass}>Nama (untuk akun baru)</label>
                <input id="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="phone" className={labelClass}>Nomor HP (opsional)</label>
                <input id="phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} />
              </div>
              <div>
                <label htmlFor="password" className={labelClass}>Password awal (akun baru, maks. 72 byte UTF-8)</label>
                <input id="password" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className={inputClass} />
              </div>
              <button type="submit" disabled={addMember.isPending} className={`${btnPrimary} w-full`}>Tambah Re-Jastiper</button>
            </form>
          </section>

          <section className="space-y-2">
            <h2 className="font-semibold">Daftar Re-Jastiper</h2>
            {members.isLoading ? <LoadingText /> : null}
            {members.data && members.data.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada Re-Jastiper di tenant ini.</p> : null}
            {(members.data || []).map((member) => (
              <article key={member.id} className="rounded-lg border bg-card p-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-medium">{member.user?.name || '-'} <span className="text-xs text-muted-foreground">({member.status})</span></p>
                    <p className="text-xs text-muted-foreground">{member.user?.email} · {member.user?.phone || '-'}</p>
                    <p className="text-xs text-muted-foreground">Assignment aktif: {member.activeAssignmentCount ?? 0}</p>
                  </div>
                  <div className="flex gap-2">
                    {member.status !== 'ACTIVE' ? (
                      <button onClick={() => changeStatus(member.id, 'ACTIVE')} disabled={updateMember.isPending} className={btnSecondary}>Aktifkan</button>
                    ) : (
                      <button onClick={() => changeStatus(member.id, 'SUSPENDED')} disabled={updateMember.isPending} className={btnSecondary}>Suspend</button>
                    )}
                    <button onClick={() => changeStatus(member.id, 'REMOVED')} disabled={updateMember.isPending} className={btnDanger}>Hapus</button>
                  </div>
                </div>
              </article>
            ))}
          </section>
        </div>
      </Shell>
    </RequireRole>
  );
}
