'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRejastiperOrders } from '@jastip/api-client';
import { ErrorText, formatRupiah, LoadingText, RequireRole, Shell, StatusBadge } from '@/components/Bits';

const FILTERS = [
  ['', 'Semua'],
  ['READY_TO_PROCESS', 'Siap Diproses'],
  ['IN_PROCESS', 'Diproses'],
  ['PURCHASE_PROOF_UPLOADED', 'Bukti Diunggah'],
  ['COMPLETED', 'Selesai'],
  ['FAILED_EXPIRED', 'Gagal/Kadaluarsa'],
];

export default function RejastiperOrdersPage() {
  const [status, setStatus] = useState('');
  const orders = useRejastiperOrders(status || undefined);

  return (
    <RequireRole role="rejastiper">
      <Shell role="rejastiper" title="Order Saya">
        <div className="mb-3 flex flex-wrap gap-2">
          {FILTERS.map(([value, label]) => (
            <button
              key={value}
              onClick={() => setStatus(value)}
              className={`min-h-[44px] rounded-md px-3 text-sm ${status === value ? 'bg-primary text-primary-foreground' : 'border'}`}
            >
              {label}
            </button>
          ))}
        </div>
        {orders.isLoading ? <LoadingText /> : null}
        {orders.isError ? <ErrorText message={orders.error instanceof Error ? orders.error.message : 'Gagal memuat order'} /> : null}
        {orders.data && orders.data.length === 0 ? (
          <p className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">Belum ada order untuk Anda.</p>
        ) : null}
        <div className="space-y-2">
          {(orders.data || []).map((order) => (
            <Link key={order.id} href={`/rejastiper/orders/${order.id}`} className="block rounded-lg border bg-card p-4 hover:bg-secondary">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{order.orderNumber}</p>
                <StatusBadge status={order.status} label={order.statusLabel} />
              </div>
              <p className="mt-1 text-sm">{order.itemCount} item · {formatRupiah(order.grandTotal)}</p>
              <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleString('id-ID')}{order.resiNumber ? ` · Resi ${order.resiNumber}` : ''}</p>
            </Link>
          ))}
        </div>
      </Shell>
    </RequireRole>
  );
}
