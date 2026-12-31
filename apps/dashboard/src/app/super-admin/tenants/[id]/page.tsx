'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  useSuperMemberActions,
  useSuperTenant,
  useSuperTenantAction,
  useSuperTenantMembers,
} from '@jastip/api-client';
import { btnDanger, btnPrimary, btnSecondary, ErrorText, formatRupiah, inputClass, labelClass, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function SuperAdminTenantDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const tenant = useSuperTenant(id);
  const members = useSuperTenantMembers(id);
  const tenantAction = useSuperTenantAction();
  const memberAction = useSuperMemberActions(id);
  const [editForm, setEditForm] = useState({ name: '', description: '' });
  const [loaded, setLoaded] = useState(false);
  const [memberForm, setMemberForm] = useState({ userId: '', role: 'ADMIN_JASTIPER' as 'ADMIN_JASTIPER' | 'RE_JASTIPER' });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (tenant.data && !loaded) {
      setEditForm({ name: tenant.data.name, description: tenant.data.description || '' });
      setLoaded(true);
    }
  }, [tenant.data, loaded]);

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      await tenantAction.mutateAsync({ type: 'update', id, data: { name: editForm.name.trim(), description: editForm.description.trim() || null } });
      setSuccess('Profil tenant diperbarui');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan profil');
    }
  }

  async function setTenantStatus(type: 'activate' | 'suspend') {
    setError('');
    setSuccess('');
    try {
      await tenantAction.mutateAsync({ type, id });
      setSuccess(type === 'activate' ? 'Tenant diaktifkan' : 'Tenant disuspend');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah status tenant');
    }
  }

  async function addMember(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!memberForm.userId.trim()) {
      setError('User ID wajib diisi (lihat daftar user)');
      return;
    }
    try {
      await memberAction.mutateAsync({ type: 'add', userId: memberForm.userId.trim(), role: memberForm.role });
      setSuccess('Membership ditambahkan');
      setMemberForm({ userId: '', role: 'RE_JASTIPER' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menambah membership');
    }
  }

  async function updateMemberStatus(membershipId: string, status: 'ACTIVE' | 'SUSPENDED' | 'REMOVED') {
    setError('');
    setSuccess('');
    try {
      await memberAction.mutateAsync({ type: 'update', membershipId, status });
      setSuccess('Status membership diperbarui');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengubah membership');
    }
  }

  if (tenant.isLoading) return <RequireRole role="super"><Shell role="super" title="Detail Tenant"><LoadingText /></Shell></RequireRole>;
  if (tenant.isError || !tenant.data) {
    return <RequireRole role="super"><Shell role="super" title="Detail Tenant"><ErrorText message="Tenant tidak ditemukan." /></Shell></RequireRole>;
  }
  const data = tenant.data;

  return (
    <RequireRole role="super">
      <Shell
        role="super"
        title={`Tenant ${data.name}`}
        actions={
          <div className="flex gap-2">
            {data.status === 'ACTIVE' ? (
              <button onClick={() => setTenantStatus('suspend')} disabled={tenantAction.isPending} className={btnDanger}>Suspend</button>
            ) : (
              <button onClick={() => setTenantStatus('activate')} disabled={tenantAction.isPending} className={btnPrimary}>Aktifkan</button>
            )}
            <Link href="/super-admin/tenants" className={`${btnSecondary} inline-flex items-center`}>Kembali</Link>
          </div>
        }
      >
        {error ? <ErrorText message={error} /> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">Profil Tenant</h2>
            <p className="text-sm">Status: <strong>{data.status}</strong> · Slug: <code>{data.slug}</code></p>
            <p className="mt-1 text-sm">Fee jastip: {formatRupiah(data.jastipFeePerItem)} / item</p>
            <p className="mt-1 text-sm">Assign manual: {data.allowManualAssign ? 'aktif' : 'nonaktif'} · Pool klaim: {data.allowPoolClaim ? 'aktif' : 'nonaktif'}</p>
            <form onSubmit={saveProfile} className="mt-3 space-y-2">
              <div>
                <label htmlFor="edit-name" className={labelClass}>Nama tenant</label>
                <input id="edit-name" value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="edit-desc" className={labelClass}>Deskripsi</label>
                <textarea id="edit-desc" value={editForm.description} onChange={(e) => setEditForm({ ...editForm, description: e.target.value })} rows={2} className="w-full rounded-md border bg-card px-3 py-2 text-sm" />
              </div>
              <button type="submit" disabled={tenantAction.isPending} className={btnPrimary}>Simpan Profil</button>
            </form>
          </section>

          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">Domain</h2>
            <ul className="space-y-2 text-sm">
              {data.domains.map((domain) => (
                <li key={domain.id} className="rounded-md border p-2">
                  <p className="font-medium">{domain.hostname} {domain.isPrimary ? '(utama)' : ''}</p>
                  <p className="text-xs text-muted-foreground">{domain.type} · {domain.status}</p>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-xs text-muted-foreground">Custom domain penuh belum tersedia di MVP.</p>

            <h2 className="mb-2 mt-4 font-semibold">Ringkasan Order</h2>
            <p className="text-sm">Total order: {data.orderSummary?.total ?? 0}</p>
            <div className="mt-1 grid grid-cols-2 gap-1 text-xs text-muted-foreground">
              {Object.entries(data.orderSummary?.byStatus || {}).map(([status, count]) => (
                <span key={status}>{status}: {count}</span>
              ))}
            </div>

            <h2 className="mb-2 mt-4 font-semibold">QRIS Tenant (metadata)</h2>
            {(data.qrisAccounts || []).length === 0 ? <p className="text-sm text-muted-foreground">Belum ada QRIS.</p> : null}
            <ul className="space-y-1 text-sm">
              {(data.qrisAccounts || []).map((qris) => (
                <li key={qris.id}>{qris.label} · {qris.merchantName || '-'} · {qris.isActive ? 'aktif' : 'riwayat'}</li>
              ))}
            </ul>
            <p className="mt-1 text-xs text-muted-foreground">Super Admin tidak mengelola QRIS tenant.</p>
          </section>

          <section className="rounded-lg border bg-card p-4 lg:col-span-2">
            <h2 className="mb-2 font-semibold">Anggota & Membership</h2>
            <form onSubmit={addMember} className="mb-3 flex flex-wrap items-end gap-2">
              <div className="min-w-[240px] flex-1">
                <label htmlFor="member-user" className={labelClass}>User ID</label>
                <input id="member-user" value={memberForm.userId} onChange={(e) => setMemberForm({ ...memberForm, userId: e.target.value })} placeholder="ID user dari halaman User" className={inputClass} />
              </div>
              <div>
                <label htmlFor="member-role" className={labelClass}>Role</label>
                <select id="member-role" value={memberForm.role} onChange={(e) => setMemberForm({ ...memberForm, role: e.target.value as 'ADMIN_JASTIPER' | 'RE_JASTIPER' })} className={inputClass}>
                  <option value="RE_JASTIPER">RE_JASTIPER</option>
                  <option value="ADMIN_JASTIPER">ADMIN_JASTIPER</option>
                </select>
              </div>
              <button type="submit" disabled={memberAction.isPending} className={btnPrimary}>Tambah Membership</button>
            </form>

            {members.isLoading ? <LoadingText /> : null}
            <div className="space-y-2">
              {(members.data || []).map((member) => (
                <article key={member.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
                  <div>
                    <p className="font-medium">{member.user?.name} <span className="text-xs text-muted-foreground">({member.role} · {member.status})</span></p>
                    <p className="text-xs text-muted-foreground">{member.user?.email} · user id: <code>{member.userId}</code></p>
                  </div>
                  <div className="flex gap-2">
                    {member.status !== 'ACTIVE' ? (
                      <button onClick={() => updateMemberStatus(member.id, 'ACTIVE')} disabled={memberAction.isPending} className={btnSecondary}>Aktifkan</button>
                    ) : (
                      <button onClick={() => updateMemberStatus(member.id, 'SUSPENDED')} disabled={memberAction.isPending} className={btnSecondary}>Suspend</button>
                    )}
                    <button onClick={() => updateMemberStatus(member.id, 'REMOVED')} disabled={memberAction.isPending} className={btnDanger}>Hapus</button>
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
