'use client';

import { useState } from 'react';
import type { TrackingOrderDto } from '@jastip/api-client';
import { devTenantHost } from '@jastip/api-client';
import { Money, StatusBadge } from '@/components/Bits';
import { apiUrl, downloadBlob } from '@/lib/download';

export function TrackingView({ order, trackingToken }: { order: TrackingOrderDto; trackingToken: string }) {
  const [downloadError, setDownloadError] = useState('');

  async function downloadReceipt() {
    setDownloadError('');
    try {
      await downloadBlob(
        '/api/storefront/tracking/receipt',
        { Authorization: `Bearer ${trackingToken}`, 'X-Tenant-Host': devTenantHost() },
        `receipt-${order.orderNumber}.png`
      );
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Gagal mengunduh receipt');
    }
  }

  return (
    <div className="space-y-3">
      <section className="rounded-lg border bg-card p-4">
        <h2 className="text-lg font-semibold">Order {order.orderNumber}</h2>
        <div className="mt-1">
          <StatusBadge status={order.status} label={order.statusLabel} />
        </div>
        {order.resi ? <p className="text-sm">Nomor resi: <strong>{order.resi.resiNumber}</strong></p> : null}
        {order.failureReason ? <p className="mt-2 rounded-md bg-danger-bg p-2 text-sm text-danger-fg">Alasan gagal: {order.failureReason}</p> : null}
      </section>

      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">Item</h2>
        {order.items.map((item, idx) => (
          <div key={idx} className="mb-2 text-sm">
            <p className="font-medium">{item.menuName} × {item.quantity}</p>
            <p className="text-muted-foreground">Harga menu <Money value={item.menuPrice} /> + fee jastip <Money value={item.jastipFeePerItem} /></p>
          </div>
        ))}
        <div className="mt-2 border-t pt-2 text-sm">
          <div className="flex justify-between"><span>Subtotal menu</span><span><Money value={order.subtotal} /></span></div>
          <div className="flex justify-between"><span>Total fee jastip</span><span><Money value={order.jastipTotal} /></span></div>
          <div className="flex justify-between font-semibold"><span>Grand total</span><span><Money value={order.grandTotal} /></span></div>
        </div>
      </section>

      {order.receipt ? (
        <section className="rounded-lg border bg-card p-4">
          <h2 className="mb-2 font-semibold">Receipt</h2>
          <p className="text-sm">Nomor receipt: {order.receipt.receiptNumber}</p>
          <button onClick={downloadReceipt} className="mt-2 min-h-[48px] rounded-md bg-primary px-4 font-medium text-primary-foreground">
            Unduh Receipt (PNG)
          </button>
          {downloadError ? <p className="mt-2 text-sm text-danger-fg">{downloadError}</p> : null}
        </section>
      ) : null}

      {order.proofs.length > 0 ? (
        <section className="rounded-lg border bg-card p-4">
          <h2 className="mb-1 font-semibold">Bukti Pembelian</h2>
          <p className="mb-3 text-xs text-muted-foreground">{order.proofPrivacyWarning}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {order.proofs.map((proof) => (
              <a key={proof.id} href={apiUrl(proof.fileUrl)} target="_blank" rel="noreferrer" className="block rounded-md border p-2 text-sm">
                {proof.mimeType.startsWith('image/') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={apiUrl(proof.fileUrl)} alt={proof.fileName} className="mb-1 max-h-56 w-full rounded object-contain" />
                ) : null}
                <span className="underline">{proof.fileName}</span>
              </a>
            ))}
          </div>
        </section>
      ) : null}

      <section className="rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">Timeline</h2>
        <ol className="space-y-2 text-sm">
          {order.timeline.map((item, idx) => (
            <li key={idx} className="border-l-2 border-primary pl-3">
              <p className="font-medium">{item.toStatusLabel || item.toStatus}</p>
              {item.note ? <p className="text-muted-foreground">{item.note}</p> : null}
              <p className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString('id-ID')}</p>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
