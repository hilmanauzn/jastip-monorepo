'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { devTenantHost, tokenStore, useCustomerMe, useStorefrontContext, useStorefrontOrder, useUploadPaymentProof } from '@jastip/api-client';
import { CustomerSessionInvalid, ErrorBox, hasInvalidSession, Loading, Money, Shell, StatusBadge } from '@/components/Bits';
import { apiUrl, downloadBlob } from '@/lib/download';
import { checkoutScope } from '@/lib/cart';

export default function OrderPage({ params }: { params: { accessToken: string } }) {
  const { accessToken } = params;
  const queryClient = useQueryClient();
  const order = useStorefrontOrder(accessToken);
  const upload = useUploadPaymentProof();
  const customer = useCustomerMe();
  const context = useStorefrontContext();
  const [mismatch, setMismatch] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [senderName, setSenderName] = useState('');
  const [note, setNote] = useState('');
  const [formMessage, setFormMessage] = useState('');
  const [downloadError, setDownloadError] = useState('');

  useEffect(() => {
    if (!order.isSuccess || !context.data) return;
    const account = customer.data?.customer;
    if (tokenStore.getCustomerAccess() ? !account : tokenStore.getCustomerRefresh()) return;
    const scope = checkoutScope(context.data.tenantId, account?.id);
    try {
      const saved = sessionStorage.getItem(scope);
      if (!saved) return;
      const result = JSON.parse(saved).result;
      if (result?.accessToken !== accessToken) return;
      if (result.orderId !== order.data.id) {
        setMismatch(true);
        return;
      }
      setMismatch(false);
      sessionStorage.removeItem(scope);
    } catch {
      setMismatch(true);
    }
  }, [accessToken, customer.data, context.data, order.isSuccess, order.data]);

  async function submitProof(e: React.FormEvent) {
    e.preventDefault();
    setFormMessage('');
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setFormMessage('Pilih file bukti bayar terlebih dahulu');
      return;
    }
    if (senderName.trim().length < 2) {
      setFormMessage('Nama pengirim wajib diisi');
      return;
    }
    try {
      await upload.mutateAsync({ accessToken, file, senderName: senderName.trim(), note: note.trim() });
      setFormMessage('Bukti bayar terkirim. Menunggu verifikasi Admin Jastiper.');
      setNote('');
      if (fileRef.current) fileRef.current.value = '';
    } catch (err) {
      setFormMessage(err instanceof Error ? err.message : 'Gagal mengunggah bukti bayar');
    }
  }

  async function downloadReceipt() {
    setDownloadError('');
    try {
      await downloadBlob(
        `/api/storefront/orders/${accessToken}/receipt`,
        { 'X-Tenant-Host': devTenantHost() },
        `receipt-${order.data?.orderNumber || 'order'}.png`
      );
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Gagal mengunduh receipt');
    }
  }

  if (order.isLoading) return <Shell><Loading /></Shell>;
  if (order.isError || !order.data || mismatch) {
    return (
      <Shell>
        <ErrorBox message="Order tidak ditemukan atau tautan tidak valid." onRetry={() => order.refetch()} />
        <Link href="/checkout" className="mt-3 inline-flex min-h-[48px] items-center text-accent-ink underline">Kembali ke checkout</Link>
      </Shell>
    );
  }
  const data = order.data;
  const latest = data.latestPayment;
  const waiting = data.status === 'WAITING_PAYMENT';

  return (
    <Shell title={data.statusLabel}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Order {data.orderNumber}</h1>
          <div className="mt-1">
            <StatusBadge status={data.status} label={data.statusLabel} />
          </div>
        </div>
        <button onClick={() => queryClient.invalidateQueries({ queryKey: ['storefront', 'order', accessToken] })} className="min-h-[48px] rounded-md border px-3 text-sm">
          Refresh
        </button>
      </div>
      <p className="mb-4 rounded-md bg-secondary p-3 text-xs text-muted-foreground">
        Tautan halaman ini rahasia. Jangan dibagikan ke orang lain.
      </p>

      <section className="mb-3 rounded-lg border bg-card p-4">
        <h2 className="mb-2 font-semibold">Item</h2>
        {data.items.map((item, idx) => (
          <div key={`${item.menuName}-${idx}`} className="mb-2 border-b pb-2 last:border-b-0 last:pb-0">
            <p className="font-medium">{item.menuName} <span className="text-sm text-muted-foreground">× {item.quantity}</span></p>
            {item.storeName ? <p className="text-xs text-muted-foreground">{item.storeName}</p> : null}
            <p className="text-sm">Harga menu: <Money value={item.menuPrice} /> · Fee jastip: <Money value={item.jastipFeePerItem} /></p>
            <p className="text-sm font-medium">Subtotal: <Money value={item.lineTotal} /></p>
            {item.notes ? <p className="text-xs text-muted-foreground">Catatan: {item.notes}</p> : null}
          </div>
        ))}
        <div className="mt-2 border-t pt-2 text-sm">
          <div className="flex justify-between"><span>Subtotal menu</span><span><Money value={data.subtotal} /></span></div>
          <div className="flex justify-between"><span>Total fee jastip</span><span><Money value={data.jastipTotal} /></span></div>
          <div className="mt-1 flex justify-between text-base font-semibold"><span>Grand total</span><span><Money value={data.grandTotal} /></span></div>
        </div>
      </section>

      {waiting ? (
        <section className="mb-3 rounded-lg border bg-card p-4">
          <h2 className="mb-2 font-semibold">Pembayaran QRIS</h2>
          <p className="mb-2 text-sm">Bayar tepat sebesar <strong><Money value={data.grandTotal} /></strong> ke QRIS berikut:</p>
          <div className="mb-2 flex justify-center">
            <div className="rounded-md bg-white p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={apiUrl(data.qris.qrisImageUrl)} alt="QRIS pembayaran tenant" className="max-h-72 w-auto rounded-md" />
            </div>
          </div>
          <p className="text-sm">Merchant: {data.qris.merchantName || data.qris.label}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Scan QRIS di atas, bayar sesuai grand total, lalu unggah bukti bayar dan isi nama pengirim.
          </p>

          {latest?.status === 'SUBMITTED' ? (
            <p className="mt-3 rounded-md bg-info-bg p-3 text-sm text-info-foreground">
              Bukti bayar sedang menunggu verifikasi Admin Jastiper.
            </p>
          ) : null}
          {latest?.status === 'REJECTED' ? (
            <p className="mt-3 rounded-md bg-danger-bg p-3 text-sm text-danger-fg">
              Bukti bayar ditolak: {latest.rejectionReason || 'tanpa alasan'}. Silakan unggah ulang bukti bayar.
            </p>
          ) : null}

          {latest?.status !== 'SUBMITTED' && (hasInvalidSession(customer.error) || hasInvalidSession(upload.error) || (!tokenStore.getCustomerAccess() && tokenStore.getCustomerRefresh())) ? (
            <CustomerSessionInvalid />
          ) : latest?.status !== 'SUBMITTED' && customer.isError ? (
            <ErrorBox message="Gagal memuat akun." onRetry={() => customer.refetch()} />
          ) : latest?.status !== 'SUBMITTED' && tokenStore.getCustomerAccess() && !customer.data ? (
            <Loading />
          ) : latest?.status !== 'SUBMITTED' ? (
            <form onSubmit={submitProof} className="mt-3 space-y-2 border-t pt-3">
              <h3 className="font-medium">Unggah Bukti Bayar</h3>
              <label htmlFor="payment-file" className="block text-sm font-medium">File bukti bayar</label>
              <input id="payment-file" ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="block min-h-[48px] w-full text-sm" required />
              <label htmlFor="payment-sender" className="block text-sm font-medium">Nama pengirim di mutasi/QRIS</label>
              <input id="payment-sender" value={senderName} onChange={(e) => setSenderName(e.target.value)} className="min-h-[48px] w-full rounded-md border px-3" required />
              <label htmlFor="payment-note" className="block text-sm font-medium">Catatan (opsional)</label>
              <input id="payment-note" value={note} onChange={(e) => setNote(e.target.value)} className="min-h-[48px] w-full rounded-md border px-3" />
              {formMessage ? <p className="text-sm text-muted-foreground">{formMessage}</p> : null}
              <button type="submit" disabled={upload.isPending} className="min-h-[48px] w-full rounded-md bg-primary px-4 font-medium text-primary-foreground disabled:opacity-60">
                {upload.isPending ? 'Mengunggah…' : latest?.status === 'REJECTED' ? 'Kirim Ulang Bukti Bayar' : 'Kirim Bukti Bayar'}
              </button>
            </form>
          ) : null}
        </section>
      ) : null}

      {!waiting && data.receipt ? (
        <section className="mb-3 rounded-lg border bg-card p-4">
          <h2 className="mb-2 font-semibold">Receipt & Resi</h2>
          <p className="text-sm">Receipt: {data.receipt.receiptNumber}</p>
          {data.resi ? (
            <p className="mt-1 text-sm">Nomor resi: <strong>{data.resi.resiNumber}</strong></p>
          ) : null}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <button onClick={downloadReceipt} className="min-h-[48px] rounded-md bg-primary px-4 font-medium text-primary-foreground">
              Unduh Receipt (PNG)
            </button>
            <Link href="/track" className="inline-flex min-h-[48px] items-center justify-center rounded-md border px-4 font-medium">
              Lacak Order
            </Link>
          </div>
          {downloadError ? <p className="mt-2 text-sm text-danger-fg">{downloadError}</p> : null}
        </section>
      ) : null}

      {data.failureReason ? (
        <p className="mb-3 rounded-md bg-danger-bg p-3 text-sm text-danger-fg">
          Order gagal/kadaluarsa: {data.failureReason}
        </p>
      ) : null}

      {data.proofs.length > 0 ? (
        <section className="mb-3 rounded-lg border bg-card p-4">
          <h2 className="mb-1 font-semibold">Bukti Pembelian</h2>
          <p className="mb-3 text-xs text-muted-foreground">{data.proofPrivacyWarning}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {data.proofs.map((proof) => (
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
