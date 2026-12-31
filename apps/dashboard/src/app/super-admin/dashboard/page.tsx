'use client';

import Link from 'next/link';
import { useSuperSummary } from '@jastip/api-client';
import { btnPrimary, ErrorText, formatRupiah, LoadingText, RequireRole, Shell, StatusBadge } from '@/components/Bits';

export default function SuperAdminDashboardPage() {
  const summary = useSuperSummary();
  return (
    <RequireRole role="super">
      <Shell role="super" title="Dashboard Super Admin">
        {summary.isLoading ? <LoadingText /> : null}
        {summary.isError ? <ErrorText message={summary.error instanceof Error ? summary.error.message : 'Gagal memuat ringkasan'} /> : null}
        {summary.data ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Card label="Tenant Aktif" value={summary.data.tenants.active} />
              <Card label="Tenant Suspended" value={summary.data.tenants.suspended} />
              <Card label="Toko Global Aktif" value={summary.data.stores} />
              <Card label="Menu Global Aktif" value={summary.data.globalMenus} />
            </div>
            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Order per Status (Lintas Tenant)</h2>
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                {Object.entries(summary.data.ordersByStatus).map(([status, count]) => (
                  <div key={status} className="rounded-md border p-2">
                    <p className="text-xs text-muted-foreground">{status}</p>
                    <p className="text-lg font-semibold">{count}</p>
                  </div>
                ))}
              </div>
            </section>
            <section className="rounded-lg border bg-card p-4">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="font-semibold">Order Terbaru</h2>
                <Link href="/super-admin/monitoring" className={btnPrimary}>Monitoring</Link>
              </div>
              {summary.data.recentOrders.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada order.</p> : null}
              <div className="space-y-2">
                {summary.data.recentOrders.map((order) => (
                  <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2 text-sm">
                    <span>{order.orderNumber} · {order.tenant.name}</span>
                    <span className="flex items-center gap-2"><StatusBadge status={order.status} /> {formatRupiah(order.grandTotal)}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>
        ) : null}
      </Shell>
    </RequireRole>
  );
}

function Card({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}
