'use client';

import Link from 'next/link';
import { useRef, useState } from 'react';
import {
  downloadWithAuth,
  rejastiperApi,
  useRejastiperOrder,
  useRejastiperOrderAction,
} from '@jastip/api-client';
import { ORDER_STATUS_LABELS, type OrderStatus } from '@jastip/shared-types';
import {
  apiAssetUrl,
  btnPrimary,
  ErrorText,
  formatRupiah,
  inputClass,
  LoadingText,
  Notice,
  RequireRole,
  Shell,
  StatusBadge,
} from '@/components/Bits';

export default function RejastiperOrderDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const order = useRejastiperOrder(id);
  const action = useRejastiperOrderAction();
  const fileRef = useRef<HTMLInputElement>(null);
  const [note, setNote] = useState('');
  const [message, setMessage] = useState<{ tone: 'error' | 'success'; text: string } | null>(null);

  async function startOrder() {
    setMessage(null);
    try {
      await action.mutateAsync({ orderId: id, type: 'start' });
      setMessage({ tone: 'success', text: 'Order ditandai Diproses' });
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Gagal memulai order' });
    }
  }

  async function uploadProof(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setMessage({ tone: 'error', text: 'Pilih file bukti pembelian terlebih dahulu' });
      return;
    }
    try {
      await action.mutateAsync({ orderId: id, type: 'proof', file, note: note.trim() });
      setMessage({ tone: 'success', text: 'Bukti pembelian diunggah' });
      setNote('');
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Gagal mengunggah bukti' });
    }
  }

  async function downloadReceipt() {
    try {
      const blob = await downloadWithAuth(rejastiperApi.receiptPath(id));
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `receipt-${order.data?.orderNumber || id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Gagal mengunduh receipt' });
    }
  }

  if (order.isLoading) return <RequireRole role="rejastiper"><Shell role="rejastiper" title="Detail Order"><LoadingText /></Shell></RequireRole>;
  if (order.isError || !order.data) {
    return (
      <RequireRole role="rejastiper">
        <Shell role="rejastiper" title="Detail Order">
          <ErrorText message="Order tidak ditemukan atau bukan milik Anda di tenant aktif." />
        </Shell>
      </RequireRole>
    );
  }
  const data = order.data;
  const canStart = data.status === 'READY_TO_PROCESS';
  const canUpload = data.status === 'IN_PROCESS' || data.status === 'PURCHASE_PROOF_UPLOADED';

  return (
    <RequireRole role="rejastiper">
      <Shell role="rejastiper" title={`Order ${data.orderNumber}`}>
        <div className="mb-3">
          <Link href="/rejastiper/orders" className="text-sm text-accent-ink underline">← Kembali</Link>
        </div>
        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}

        <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <section className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Ringkasan</h2>
                <StatusBadge status={data.status} label={data.statusLabel} />
              </div>
              <p className="mt-2 text-sm">Customer: <strong>{data.customer.name}</strong> · {data.customer.phone}</p>
              {data.customer.note ? <p className="text-sm text-muted-foreground">Catatan: {data.customer.note}</p> : null}
              {data.resi ? <p className="text-sm">Resi: {data.resi.resiNumber}</p> : null}
              {data.failureReason ? <p className="text-sm text-danger-fg">Alasan gagal: {data.failureReason}</p> : null}
            </section>

            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Item</h2>
              {data.items.map((item, idx) => (
                <div key={idx} className="mb-2 border-b pb-2 text-sm last:border-b-0 last:pb-0">
                  <p className="font-medium">{item.menuName} × {item.quantity}</p>
                  <p className="text-xs text-muted-foreground">{item.storeName || 'Menu tenant'}{item.notes ? ` · ${item.notes}` : ''}</p>
                  <p>Harga menu {formatRupiah(item.menuPrice)} · Fee jastip {formatRupiah(item.jastipFeePerItem)}</p>
                </div>
              ))}
              <div className="mt-2 border-t pt-2 text-sm">
                <div className="flex justify-between"><span>Subtotal menu</span><span>{formatRupiah(data.subtotal)}</span></div>
                <div className="flex justify-between"><span>Total fee jastip</span><span>{formatRupiah(data.jastipTotal)}</span></div>
                <div className="flex justify-between font-semibold"><span>Grand total</span><span>{formatRupiah(data.grandTotal)}</span></div>
              </div>
            </section>

            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Bukti Pembelian</h2>
              {data.proofs.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada bukti pembelian.</p> : null}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {data.proofs.map((proof) => (
                  <a key={proof.id} href={apiAssetUrl(proof.fileUrl)} target="_blank" rel="noreferrer" className="rounded-md border p-2 text-sm">
                    <span className="block underline">{proof.fileName}</span>
                    <span className="text-xs text-muted-foreground">{new Date(proof.createdAt).toLocaleString('id-ID')}</span>
                  </a>
                ))}
              </div>
            </section>

            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Timeline</h2>
              <ol className="space-y-2 text-sm">
                {data.timeline.map((item, idx) => (
                  <li key={idx} className="border-l-2 border-primary pl-3">
                    <p className="font-medium">{ORDER_STATUS_LABELS[item.toStatus as OrderStatus] ?? item.toStatus}</p>
                    <p className="text-xs text-muted-foreground">{new Date(item.createdAt).toLocaleString('id-ID')}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="space-y-4">
            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Aksi</h2>
              {canStart ? (
                <button onClick={startOrder} disabled={action.isPending} className={`${btnPrimary} w-full`}>Mulai Proses</button>
              ) : null}
              {canUpload ? (
                <form onSubmit={uploadProof} className="space-y-2">
                  <p className="text-xs text-muted-foreground">
                    Unggah bukti untuk order ini saja. Jangan sertakan data customer lain karena bukti tampil di tracking customer.
                  </p>
                  <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="block w-full text-sm" required />
                  <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan (opsional)" className={inputClass} />
                  <button type="submit" disabled={action.isPending} className={`${btnPrimary} w-full`}>
                    {action.isPending ? 'Mengunggah…' : 'Unggah Bukti Pembelian'}
                  </button>
                </form>
              ) : null}
              {data.status === 'PURCHASE_PROOF_UPLOADED' ? (
                <p className="mt-2 text-sm text-muted-foreground">Menunggu Admin Jastiper menandai Selesai.</p>
              ) : null}
              {data.status === 'COMPLETED' || data.status === 'FAILED_EXPIRED' ? (
                <p className="text-sm text-muted-foreground">Order final. Tidak ada aksi.</p>
              ) : null}
              {data.status === 'IN_PROCESS' && !canUpload ? <p className="text-sm text-muted-foreground">Order sedang diproses.</p> : null}
              {data.receipt ? (
                <button onClick={downloadReceipt} className={`${btnPrimary} mt-3 w-full`}>Unduh Receipt (PNG)</button>
              ) : null}
            </section>
          </aside>
        </div>
      </Shell>
    </RequireRole>
  );
}
