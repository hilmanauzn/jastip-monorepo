'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useClaimPoolOrder, useRejastiperPool, useRejastiperSummary } from '@jastip/api-client';
import { btnPrimary, ErrorText, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function RejastiperPoolPage() {
  const router = useRouter();
  const pool = useRejastiperPool();
  const summary = useRejastiperSummary();
  const claim = useClaimPoolOrder();
  const [error, setError] = useState('');
  const [claiming, setClaiming] = useState<string | null>(null);

  async function claimOrder(orderId: string) {
    setError('');
    setClaiming(orderId);
    try {
      const result = await claim.mutateAsync(orderId);
      router.push(`/rejastiper/orders/${result.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Klaim gagal');
      await pool.refetch();
    } finally {
      setClaiming(null);
    }
  }

  return (
    <RequireRole role="rejastiper">
      <Shell role="rejastiper" title="Pool Order">
        {summary.data && !summary.data.poolEnabled ? (
          <Notice tone="info">Pool klaim tidak diaktifkan untuk tenant ini.</Notice>
        ) : null}
        {error ? <ErrorText message={error} /> : null}
        {pool.isLoading ? <LoadingText /> : null}
        {pool.isError ? (
          <ErrorText message={pool.error instanceof Error ? pool.error.message : 'Pool tidak tersedia'} />
        ) : null}
        {pool.data && pool.data.length === 0 ? (
          <p className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">Tidak ada order di pool saat ini.</p>
        ) : null}
        <div className="space-y-3">
          {(pool.data || []).map((order) => (
            <article key={order.id} className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{order.orderNumber}</p>
                <span className="text-xs text-muted-foreground">Masuk pool: {order.readyAt ? new Date(order.readyAt).toLocaleString('id-ID') : '-'}</span>
              </div>
              <p className="mt-1 text-sm">Jumlah item: {order.itemCount}</p>
              <ul className="mt-1 list-inside list-disc text-sm text-muted-foreground">
                {order.items.map((item, idx) => (
                  <li key={idx}>{item.menuName} × {item.quantity}{item.notes ? ` (${item.notes})` : ''}</li>
                ))}
              </ul>
              {order.customerNote ? <p className="mt-1 text-sm">Catatan order: {order.customerNote}</p> : null}
              <p className="mt-1 text-xs text-muted-foreground">Nama dan nomor HP customer ditampilkan setelah klaim.</p>
              <button
                onClick={() => claimOrder(order.id)}
                disabled={claiming !== null}
                className={`${btnPrimary} mt-3`}
              >
                {claiming === order.id ? 'Mengklaim…' : 'Klaim Order'}
              </button>
            </article>
          ))}
        </div>
      </Shell>
    </RequireRole>
  );
}
