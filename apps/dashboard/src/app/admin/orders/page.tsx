'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useAdminOrders } from '@jastip/api-client';
import { btnPrimary, ErrorText, formatRupiah, inputClass, LoadingText, RequireRole, Shell, StatusBadge } from '@/components/Bits';

const STATUS_OPTIONS = [
  ['', 'Semua status'],
  ['WAITING_PAYMENT', 'Menunggu Pembayaran'],
  ['PAYMENT_VERIFIED', 'Pembayaran Diverifikasi'],
  ['READY_TO_PROCESS', 'Siap Diproses'],
  ['IN_PROCESS', 'Diproses'],
  ['PURCHASE_PROOF_UPLOADED', 'Bukti Pembelian Diunggah'],
  ['COMPLETED', 'Selesai'],
  ['FAILED_EXPIRED', 'Gagal/Kadaluarsa'],
];

export default function AdminOrdersPage() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const orders = useAdminOrders({ status: status || undefined, search: search || undefined, page, limit: 20 });

  return (
    <RequireRole role="admin">
      <Shell role="admin" title="Order Tenant">
        <div className="mb-3 flex flex-wrap gap-2">
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={`${inputClass} max-w-xs`} aria-label="Filter status">
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Cari nomor order, nama, HP" className={`${inputClass} max-w-xs`} />
        </div>

        {orders.isLoading ? <LoadingText /> : null}
        {orders.isError ? <ErrorText message={orders.error instanceof Error ? orders.error.message : 'Gagal memuat order'} /> : null}
        {orders.data && orders.data.length === 0 ? (
          <p className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">Belum ada order.</p>
        ) : null}

        <div className="space-y-2">
          {(orders.data || []).map((order) => (
            <Link key={order.id} href={`/admin/orders/${order.id}`} className="block rounded-lg border bg-card p-4 hover:bg-secondary">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{order.orderNumber}</p>
                <StatusBadge status={order.status} label={order.statusLabel} />
              </div>
              <p className="mt-1 text-sm">{order.customerName} · {order.customerPhone}</p>
              <p className="text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleString('id-ID')} · {formatRupiah(order.grandTotal)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {order.activeAssignment?.assignee ? `Pelaksana: ${order.activeAssignment.assignee.name}` : 'Belum ada pelaksana'}
                {order.resiNumber ? ` · Resi ${order.resiNumber}` : ''}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="min-h-[44px] rounded-md border px-3 text-sm">Sebelumnya</button>
          <span className="text-sm">Halaman {page}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={orders.data ? orders.data.length < 20 : true} className="min-h-[44px] rounded-md border px-3 text-sm">Berikutnya</button>
        </div>
      </Shell>
    </RequireRole>
  );
}
