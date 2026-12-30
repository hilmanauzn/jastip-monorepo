'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { staffAuthApi, tokenStore, type MembershipDto } from '@jastip/api-client';
import { btnPrimary, ErrorText, saveLoginContext, ThemeToggle } from '@/components/Bits';

export default function SelectTenantPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [memberships, setMemberships] = useState<MembershipDto[]>([]);
  const [token, setToken] = useState<string>('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const selectionToken = localStorage.getItem('selection_token');
      const pendingRaw = localStorage.getItem('pending_memberships');
      if (selectionToken && pendingRaw) {
        setToken(selectionToken);
        try {
          const parsed = JSON.parse(pendingRaw) as MembershipDto[];
          setMemberships(parsed);
        } catch {
          setError('Daftar membership tidak valid');
        }
        setLoading(false);
        return;
      }
      const access = tokenStore.getStaffAccess();
      if (!access) {
        router.replace('/login');
        return;
      }
      try {
        const me = await staffAuthApi.me();
        setToken(access);
        setMemberships(me.memberships || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Gagal memuat membership');
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, [router]);

  async function choose(tenantId: string) {
    setSelecting(tenantId);
    setError('');
    try {
      const result = await staffAuthApi.selectTenant(tenantId, token);
      queryClient.clear();
      const ctx = saveLoginContext(result);
      localStorage.removeItem('selection_token');
      localStorage.removeItem('pending_memberships');
      if (!ctx) {
        setError('Respons pilih tenant tidak lengkap');
        return;
      }
      if (ctx.membershipRole === 'ADMIN_JASTIPER') router.push('/admin/dashboard');
      else router.push('/rejastiper/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memilih tenant');
    } finally {
      setSelecting(null);
    }
  }

  return (
    <main className="relative mx-auto max-w-2xl px-4 py-8">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <h1 className="mb-1 text-2xl font-bold">Pilih Tenant Aktif</h1>
      <p className="mb-4 text-sm text-muted-foreground">Data yang tampil hanya milik tenant yang dipilih.</p>
      {error ? <ErrorText message={error} /> : null}
      {loading ? <p className="text-sm text-muted-foreground">Memuat…</p> : null}
      {!loading && memberships.length === 0 ? (
        <p className="rounded-md border bg-card p-4 text-sm text-muted-foreground">Tidak ada membership aktif.</p>
      ) : null}
      <div className="mt-3 space-y-3">
        {memberships.map((membership) => (
          <article key={membership.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-4">
            <div>
              <p className="font-semibold">{membership.tenant?.name || membership.tenantId}</p>
              <p className="text-sm text-muted-foreground">{membership.tenant?.slug} · {membership.role}</p>
            </div>
            <button
              onClick={() => choose(membership.tenantId)}
              disabled={selecting !== null}
              className={btnPrimary}
            >
              {selecting === membership.tenantId ? 'Memilih…' : 'Pilih Tenant'}
            </button>
          </article>
        ))}
      </div>
    </main>
  );
}
