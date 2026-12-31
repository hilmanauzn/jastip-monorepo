'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useAdminOrders } from '@jastip/api-client';
import { ErrorText, formatRupiah, inputClass, LoadingText, RequireRole, Shell, StatusBadge } from '@/components/Bits';
import { OrderDateRange } from '@/components/OrderDateRange';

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
  return (
    <RequireRole role="admin">
      <Shell role="admin" title="Order Tenant">
        <Suspense fallback={<LoadingText />}>
          <OrderList />
        </Suspense>
      </Shell>
    </RequireRole>
  );
}

function OrderList() {
  const params = useSearchParams();
  const status = STATUS_OPTIONS.find(([value]) => value === params.get('status'))?.[0] ?? '';
  const [search, setSearch] = useState('');
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  return <FilteredOrders key={`${status}:${from}:${to}`} status={status} from={from} to={to} search={search} setSearch={setSearch} />;
}

function FilteredOrders({ status, from, to, search, setSearch }: {
  status: string;
  from: string;
  to: string;
  search: string;
  setSearch: (search: string) => void;
}) {
  const router = useRouter();
  const [range, setRange] = useState({ from, to });
  const [page, setPage] = useState(1);
  const orders = useAdminOrders({ status, search, ...range, page, limit: 20 });
  const query = { status: status || undefined, from: range.from || undefined, to: range.to || undefined };

  return (
    <>
        <div className="mb-3 flex flex-wrap items-end gap-2">
          <select value={status} onChange={(e) => {
            const next = new URLSearchParams();
            if (e.target.value) next.set('status', e.target.value);
            if (range.from) next.set('from', range.from);
            if (range.to) next.set('to', range.to);
            router.replace(next.toString() ? `/admin/orders?${next}` : '/admin/orders', { scroll: false });
          }} className={`${inputClass} max-w-xs`} aria-label="Filter status">
            {STATUS_OPTIONS.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Cari nomor order, nama, HP" aria-label="Cari nomor order, nama, HP" className={`${inputClass} max-w-xs`} />
          <OrderDateRange {...range} onChange={(dates) => { setRange(dates); setPage(1); }} />
        </div>

        {orders.isLoading ? <LoadingText /> : null}
        {orders.isError ? <ErrorText message={orders.error instanceof Error ? orders.error.message : 'Gagal memuat order'} /> : null}
        {orders.data && orders.data.length === 0 ? (
          <p className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">Tidak ada order sesuai filter.</p>
        ) : null}

        <div className="space-y-2">
          {(orders.data || []).map((order) => (
            <Link key={order.id} href={{ pathname: `/admin/orders/${order.id}`, query }} className="block rounded-lg border bg-card p-4 hover:bg-secondary">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-semibold">{order.orderNumber}</p>
                <StatusBadge status={order.status} label={order.statusLabel} />
              </div>
              <p className="mt-1 text-sm">{order.customerName} · {order.customerPhone}</p>
              <p className="text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB · {formatRupiah(order.grandTotal)}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {order.activeAssignment?.assignee ? `Pelaksana: ${order.activeAssignment.assignee.name}` : 'Belum ada pelaksana'}
                {order.resiNumber ? ` · Resi ${order.resiNumber}` : ''}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page <= 1} className="min-h-[48px] rounded-md border px-3 text-sm">Sebelumnya</button>
          <span className="text-sm">Halaman {page}</span>
          <button onClick={() => setPage((p) => p + 1)} disabled={orders.data ? orders.data.length < 20 : true} className="min-h-[48px] rounded-md border px-3 text-sm">Berikutnya</button>
        </div>
    </>
  );
}
