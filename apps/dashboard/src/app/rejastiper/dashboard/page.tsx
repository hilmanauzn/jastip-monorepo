'use client';

import Link from 'next/link';
import { useRejastiperSummary } from '@jastip/api-client';
import { btnPrimary, ErrorText, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function RejastiperDashboardPage() {
  const summary = useRejastiperSummary();
  return (
    <RequireRole role="rejastiper">
      <Shell role="rejastiper" title="Dashboard Re-Jastiper">
        {summary.isLoading ? <LoadingText /> : null}
        {summary.isError ? <ErrorText message={summary.error instanceof Error ? summary.error.message : 'Gagal memuat ringkasan'} /> : null}
        {summary.data ? (
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Tenant aktif: <strong>{summary.data.tenant.name}</strong> ({summary.data.tenant.slug})
            </p>
            {!summary.data.poolEnabled ? (
              <Notice tone="info">Pool klaim tidak diaktifkan oleh Admin Jastiper tenant ini. Anda hanya bisa melihat order yang di-assign manual.</Notice>
            ) : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border bg-card p-4">
                <p className="text-sm text-muted-foreground">Pool Tersedia</p>
                <p className="mt-1 text-2xl font-semibold">{summary.data.counts.pool}</p>
              </div>
              <div className="rounded-lg border bg-card p-4">
                <p className="text-sm text-muted-foreground">Order Aktif Saya</p>
                <p className="mt-1 text-2xl font-semibold">{summary.data.counts.activeOrders}</p>
              </div>
              <div className="rounded-lg border bg-card p-4">
                <p className="text-sm text-muted-foreground">Order Selesai</p>
                <p className="mt-1 text-2xl font-semibold">{summary.data.counts.completedOrders}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/rejastiper/pool" className={btnPrimary}>Lihat Pool</Link>
              <Link href="/rejastiper/orders" className={btnPrimary}>Order Saya</Link>
            </div>
          </div>
        ) : null}
      </Shell>
    </RequireRole>
  );
}
