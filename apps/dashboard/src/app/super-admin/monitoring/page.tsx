'use client';

import { useState } from 'react';
import { useSuperMonitoringOrder, useSuperMonitoringOrders, useSuperTenants } from '@jastip/api-client';
import { ErrorText, formatRupiah, inputClass, LoadingText, Notice, RequireRole, Shell, StatusBadge } from '@/components/Bits';
import { OrderDateRange } from '@/components/OrderDateRange';

interface MonitoringDetail {
  orderNumber: string;
  tenant: { name: string; slug: string };
  customer: { name: string; phone: string; note: string | null };
  status: string;
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
  failureReason: string | null;
  items: Array<{ menuName: string; quantity: number; menuPrice: number; jastipFeePerItem: number; lineTotal: number }>;
  payments: Array<{ id: string; amount: number; method: string; status: string; senderName: string; submittedAt: string; rejectionReason: string | null }>;
  receipt: { receiptNumber: string; generatedAt: string; fileName: string; mimeType: string } | null;
  resi: { resiNumber: string; createdAt: string } | null;
  timeline: Array<{ fromStatus: string | null; toStatus: string; actorRole: string; note: string | null; createdAt: string }>;
}

const STATUSES = [
  ['', 'Semua status'],
  ['WAITING_PAYMENT', 'WAITING_PAYMENT'],
  ['PAYMENT_VERIFIED', 'PAYMENT_VERIFIED'],
  ['READY_TO_PROCESS', 'READY_TO_PROCESS'],
  ['IN_PROCESS', 'IN_PROCESS'],
  ['PURCHASE_PROOF_UPLOADED', 'PURCHASE_PROOF_UPLOADED'],
  ['COMPLETED', 'COMPLETED'],
  ['FAILED_EXPIRED', 'FAILED_EXPIRED'],
];

export default function SuperAdminMonitoringPage() {
  const tenants = useSuperTenants({ limit: 100 });
  const [filters, setFilters] = useState({ tenantId: '', status: '', search: '', from: '', to: '', page: 1 });
  const orders = useSuperMonitoringOrders(filters);
  const [selectedId, setSelectedId] = useState('');
  const detail = useSuperMonitoringOrder(selectedId);
  const detailData = detail.data as unknown as MonitoringDetail | undefined;

  function changeFilters(changes: Partial<typeof filters>) {
    setSelectedId('');
    setFilters({ ...filters, page: 1, ...changes });
  }

  return (
    <RequireRole role="super">
      <Shell role="super" title="Monitoring Order (Read-Only)">
        <Notice tone="info">Monitoring lintas tenant bersifat baca saja. Super Admin tidak dapat memverifikasi pembayaran atau mengubah status order.</Notice>
        <div className="mt-3 mb-3 flex flex-wrap items-end gap-2">
          <select
            value={filters.tenantId}
            onChange={(e) => changeFilters({ tenantId: e.target.value })}
            className={`${inputClass} max-w-xs`}
            aria-label="Filter tenant"
          >
            <option value="">Semua tenant</option>
            {(tenants.data || []).map((tenant) => (
              <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
            ))}
          </select>
          <select
            value={filters.status}
            onChange={(e) => changeFilters({ status: e.target.value })}
            className={`${inputClass} max-w-xs`}
            aria-label="Filter status"
          >
            {STATUSES.map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <input
            value={filters.search}
            onChange={(e) => changeFilters({ search: e.target.value })}
            placeholder="Cari nomor order, nama, HP"
            aria-label="Cari nomor order, nama, HP"
            className={`${inputClass} max-w-xs`}
          />
          <OrderDateRange from={filters.from} to={filters.to} onChange={changeFilters} />
        </div>

        {orders.isLoading ? <LoadingText /> : null}
        {orders.isError ? <ErrorText message="Gagal memuat order monitoring." /> : null}
        {orders.data && orders.data.length === 0 ? <p className="text-sm text-muted-foreground">Tidak ada order sesuai filter.</p> : null}

        <div className="space-y-2">
          {(orders.data || []).map((order) => (
            <button
              key={order.id}
              onClick={() => setSelectedId(order.id)}
              className={`block w-full rounded-lg border bg-card p-3 text-left text-sm hover:bg-secondary ${selectedId === order.id ? 'ring-2 ring-primary' : ''}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{order.orderNumber} · {order.tenant.name}</span>
                <StatusBadge status={order.status} />
              </div>
              <p className="text-xs text-muted-foreground">
                {order.customerName} · {order.customerPhone} · {formatRupiah(order.grandTotal)} · {new Date(order.createdAt).toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })} WIB
              </p>
              <p className="text-xs text-muted-foreground">
                {order.itemCount} item · {order.paymentAttempts} percobaan bayar {order.resiNumber ? `· Resi ${order.resiNumber}` : ''} {order.receiptNumber ? `· Receipt ${order.receiptNumber}` : ''}
              </p>
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            onClick={() => changeFilters({ page: filters.page - 1 })}
            disabled={filters.page <= 1}
            className="min-h-[48px] rounded-md border px-3 text-sm"
          >
            Sebelumnya
          </button>
          <span className="text-sm">Halaman {filters.page}</span>
          <button
            onClick={() => changeFilters({ page: filters.page + 1 })}
            disabled={orders.data ? orders.data.length < 20 : true}
            className="min-h-[48px] rounded-md border px-3 text-sm"
          >
            Berikutnya
          </button>
        </div>

        {selectedId ? (
          <section className="mt-4 rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">Detail Order (metadata)</h2>
            {detail.isLoading ? <LoadingText /> : null}
            {detail.isError ? <ErrorText message="Gagal memuat detail order." /> : null}
            {detailData ? (
              <div className="space-y-3 text-sm">
                <p><strong>{detailData.orderNumber}</strong> · {detailData.tenant.name} ({detailData.tenant.slug})</p>
                <p>Status: {detailData.status} · Grand total: {formatRupiah(detailData.grandTotal)}</p>
                <p>Customer: {detailData.customer.name} · {detailData.customer.phone}</p>
                {detailData.failureReason ? <p className="text-danger-fg">Gagal: {detailData.failureReason}</p> : null}
                <div>
                  <h3 className="font-medium">Item</h3>
                  <ul className="list-inside list-disc">
                    {detailData.items.map((item, idx) => (
                      <li key={idx}>{item.menuName} × {item.quantity} · menu {formatRupiah(item.menuPrice)} + fee {formatRupiah(item.jastipFeePerItem)}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="font-medium">Pembayaran (tanpa file bukti)</h3>
                  {detailData.payments.map((payment) => (
                    <p key={payment.id} className="text-xs text-muted-foreground">
                      {payment.method} · {formatRupiah(payment.amount)} · {payment.senderName} · {payment.status} · {new Date(payment.submittedAt).toLocaleString('id-ID')}
                      {payment.rejectionReason ? ` · ditolak: ${payment.rejectionReason}` : ''}
                    </p>
                  ))}
                </div>
                <div>
                  <h3 className="font-medium">Receipt & Resi</h3>
                  <p className="text-xs text-muted-foreground">
                    Receipt: {detailData.receipt?.receiptNumber || '-'} · Resi: {detailData.resi?.resiNumber || '-'}
                  </p>
                </div>
                <div>
                  <h3 className="font-medium">Timeline</h3>
                  <ol className="mt-1 space-y-1">
                    {detailData.timeline.map((item, idx) => (
                      <li key={idx} className="text-xs text-muted-foreground">
                        {new Date(item.createdAt).toLocaleString('id-ID')} · {item.toStatus} · {item.actorRole}{item.note ? ` · ${item.note}` : ''}
                      </li>
                    ))}
                  </ol>
                </div>
                <p className="text-xs text-muted-foreground">File bukti bayar dan bukti pembelian tidak ditampilkan di monitoring.</p>
              </div>
            ) : null}
          </section>
        ) : null}
      </Shell>
    </RequireRole>
  );
}
