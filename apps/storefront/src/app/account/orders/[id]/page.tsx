'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ApiError, devTenantHost, storefrontApi, tokenStore, useCustomerMe } from '@jastip/api-client';
import { CustomerSessionInvalid, ErrorBox, hasInvalidSession, Loading, Money, Shell, StatusBadge } from '@/components/Bits';
import { apiUrl, downloadBlob } from '@/lib/download';

export default function CustomerOrderDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const [downloadError, setDownloadError] = useState('');
  const signedIn = Boolean(tokenStore.getCustomerAccess());
  const me = useCustomerMe();
  const order = useQuery({
    queryKey: ['storefront', 'me-order', id],
    queryFn: () => storefrontApi.meOrder(id),
    enabled: signedIn,
    retry: false,
  });

  async function downloadReceipt() {
    setDownloadError('');
    try {
      const token = tokenStore.getCustomerAccess();
      await downloadBlob(
        `/api/storefront/me/orders/${id}/receipt`,
        { Authorization: `Bearer ${token}`, 'X-Tenant-Host': devTenantHost() },
        `receipt-${order.data?.orderNumber || 'order'}.png`
      );
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Gagal mengunduh receipt');
    }
  }

  if (hasInvalidSession(me.error) || (order.error instanceof ApiError && order.error.status === 401) || (!signedIn && tokenStore.getCustomerRefresh())) {
    return <Shell><CustomerSessionInvalid /></Shell>;
  }
  if (me.isError) return <Shell><ErrorBox message="Gagal memuat akun." onRetry={() => me.refetch()} /></Shell>;
  if (signedIn && (!me.data || (!order.data && !order.isError))) return <Shell><Loading /></Shell>;
  if (!signedIn) {
    return (
      <Shell>
        <div className="rounded-lg border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">Silakan masuk untuk melihat detail order.</p>
          <Link href="/account/login" className="mt-3 inline-flex min-h-[48px] items-center rounded-md bg-primary px-4 font-medium text-primary-foreground">Masuk</Link>
        </div>
      </Shell>
    );
  }
  if (order.isError || !order.data) {
    return (
      <Shell title="Detail Order">
        <ErrorBox message={order.error?.message || 'Gagal memuat order.'} onRetry={() => order.refetch()} />
        <Link href="/account/orders" className="mt-3 inline-flex min-h-[48px] items-center text-accent-ink underline">Kembali ke riwayat order</Link>
      </Shell>
    );
  }
  const data = order.data;

  return (
    <Shell title={data.statusLabel}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Order {data.orderNumber}</h1>
        <Link href="/account/orders" className="text-sm text-accent-ink underline">Kembali</Link>
      </div>
      <section className="mb-3 rounded-lg border bg-card p-4">
        <div className="mt-1">
          <StatusBadge status={data.status} label={data.statusLabel} />
        </div>
        {data.resi ? <p className="text-sm">Resi: <strong>{data.resi.resiNumber}</strong></p> : null}
        {data.failureReason ? <p className="mt-2 rounded-md bg-danger-bg p-2 text-sm text-danger-fg">Alasan gagal: {data.failureReason}</p> : null}
      </section>
      <section className="mb-3 rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">Item</h2>
        {data.items.map((item, idx) => (
          <div key={idx} className="mb-2 text-sm">
            <p className="font-medium">{item.menuName} × {item.quantity}</p>
            <p className="text-muted-foreground">Harga menu <Money value={item.menuPrice} /> + fee jastip <Money value={item.jastipFeePerItem} /></p>
          </div>
        ))}
        <div className="mt-2 border-t pt-2 text-sm">
          <div className="flex justify-between"><span>Subtotal menu</span><span><Money value={data.subtotal} /></span></div>
          <div className="flex justify-between"><span>Total fee jastip</span><span><Money value={data.jastipTotal} /></span></div>
          <div className="flex justify-between font-semibold"><span>Grand total</span><span><Money value={data.grandTotal} /></span></div>
        </div>
      </section>
      {data.receipt ? (
        <section className="mb-3 rounded-lg border bg-card p-4">
          <h2 className="mb-2 font-semibold">Receipt</h2>
          <p className="text-sm">Nomor receipt: {data.receipt.receiptNumber}</p>
          <button onClick={downloadReceipt} className="mt-2 min-h-[48px] rounded-md bg-primary px-4 font-medium text-primary-foreground">Unduh Receipt (PNG)</button>
          {downloadError ? <p className="mt-2 text-sm text-danger-fg">{downloadError}</p> : null}
        </section>
      ) : null}
      {data.proofs.length > 0 ? (
        <section className="mb-3 rounded-lg border bg-card p-4">
          <h2 className="mb-1 font-semibold">Bukti Pembelian</h2>
          <p className="mb-2 text-xs text-muted-foreground">{data.proofPrivacyWarning}</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {data.proofs.map((proof) => (
              <a key={proof.id} href={apiUrl(proof.fileUrl)} target="_blank" rel="noreferrer" className="rounded-md border p-2 text-sm underline">
                {proof.fileName}
              </a>
            ))}
          </div>
        </section>
      ) : null}
      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">Timeline</h2>
        <ol className="space-y-2 text-sm">
          {data.timeline.map((item, idx) => (
            <li key={idx} className="border-l-2 border-primary pl-3">
              <p className="font-medium">{item.toStatusLabel || item.toStatus}</p>
              {item.note ? <p className="text-muted-foreground">{item.note}</p> : null}
              <p className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString('id-ID')}</p>
            </li>
          ))}
        </ol>
      </section>
    </Shell>
  );
}
