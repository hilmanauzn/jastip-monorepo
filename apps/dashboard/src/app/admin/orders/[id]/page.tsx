'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import {
  adminApi,
  downloadWithAuth,
  useAdminMembers,
  useAdminOrder,
  useAdminOrderAction,
  useAdminUploadProof,
  useAdminVerifyPayment,
} from '@jastip/api-client';
import {
  apiAssetUrl,
  btnDanger,
  btnPrimary,
  btnSecondary,
  ErrorText,
  formatRupiah,
  inputClass,
  LoadingText,
  Notice,
  RequireRole,
  Shell,
  StatusBadge,
} from '@/components/Bits';

export default function AdminOrderDetailPage({ params }: { params: { id: string } }) {
  const { id } = params;
  const queryClient = useQueryClient();
  const order = useAdminOrder(id);
  const members = useAdminMembers('RE_JASTIPER');
  const action = useAdminOrderAction();
  const verify = useAdminVerifyPayment();
  const upload = useAdminUploadProof();
  const fileRef = useRef<HTMLInputElement>(null);
  const [fileNote, setFileNote] = useState('');
  const [reason, setReason] = useState('');
  const [assigneeUserId, setAssigneeUserId] = useState('');
  const [message, setMessage] = useState<{ tone: 'error' | 'success' | 'info'; text: string } | null>(null);
  const [verifyInfo, setVerifyInfo] = useState<{ resiNumber: string; trackingPath: string; trackingToken: string } | null>(null);

  async function runAction(fn: () => Promise<unknown>, okMsg: string) {
    setMessage(null);
    try {
      await fn();
      setMessage({ tone: 'success', text: okMsg });
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Aksi gagal' });
    }
  }

  async function handleVerify(paymentId: string) {
    setMessage(null);
    try {
      const result = await verify.mutateAsync({ orderId: id, paymentId });
      setVerifyInfo({ resiNumber: result.resiNumber, trackingPath: result.trackingPath, trackingToken: result.trackingToken });
      setMessage({ tone: 'success', text: `Pembayaran diverifikasi. Receipt ${result.receiptNumber} dan resi ${result.resiNumber} terbit.` });
    } catch (err) {
      setMessage({ tone: 'error', text: err instanceof Error ? err.message : 'Verifikasi gagal' });
    }
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setMessage({ tone: 'error', text: 'Pilih file bukti pembelian terlebih dahulu' });
      return;
    }
    await runAction(async () => {
      await upload.mutateAsync({ orderId: id, file, note: fileNote.trim() });
      setFileNote('');
      if (fileRef.current) fileRef.current.value = '';
    }, 'Bukti pembelian diunggah');
  }

  async function downloadReceipt() {
    setMessage(null);
    try {
      const blob = await downloadWithAuth(adminApi.receiptPath(id));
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

  if (order.isLoading) return <RequireRole role="admin"><Shell role="admin" title="Detail Order"><LoadingText /></Shell></RequireRole>;
  if (order.isError || !order.data) {
    return (
      <RequireRole role="admin">
        <Shell role="admin" title="Detail Order">
          <ErrorText message="Order tidak ditemukan." />
        </Shell>
      </RequireRole>
    );
  }
  const data = order.data;
  const waiting = data.status === 'WAITING_PAYMENT';
  const terminal = data.status === 'COMPLETED' || data.status === 'FAILED_EXPIRED';
  const activeAssignment = data.assignments?.find((a) => a.status === 'ACTIVE') ?? null;
  const isSelfAssignment = activeAssignment?.source === 'SELF';
  const submittedPayment = data.payments?.find((p) => p.status === 'SUBMITTED') || null;
  const activeRejastipers = (members.data || []).filter((m) => m.status === 'ACTIVE' && m.role === 'RE_JASTIPER');

  return (
    <RequireRole role="admin">
      <Shell
        role="admin"
        title={`Order ${data.orderNumber}`}
        actions={
          <button
            onClick={() => queryClient.invalidateQueries({ queryKey: ['admin', 'order', id] })}
            className={btnSecondary}
          >
            Refresh
          </button>
        }
      >
        <div className="mb-3">
          <Link href="/admin/orders" className="text-sm text-accent-ink underline">← Kembali ke daftar order</Link>
        </div>

        {message ? <Notice tone={message.tone}>{message.text}</Notice> : null}
        {verifyInfo ? (
          <div className="mt-2">
            <Notice tone="info">
              Link tracking: <code className="break-all">/track/{verifyInfo.trackingToken}</code> (tampilkan sekali ke customer setelah verifikasi nomor HP)
            </Notice>
          </div>
        ) : null}

        <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <section className="rounded-lg border bg-card p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">Ringkasan Order</h2>
                <StatusBadge status={data.status} label={data.statusLabel} />
              </div>
              <p className="mt-2 text-sm">Customer: <strong>{data.customer.name}</strong> · {data.customer.phone}</p>
              {data.customer.note ? <p className="text-sm text-muted-foreground">Catatan: {data.customer.note}</p> : null}
              <p className="mt-1 text-sm text-muted-foreground">Dibuat: {new Date(data.createdAt).toLocaleString('id-ID')}</p>
              {data.failureReason ? <p className="mt-2 text-sm text-danger-fg">Alasan gagal: {data.failureReason}</p> : null}
            </section>

            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Item</h2>
              {data.items.map((item, idx) => (
                <div key={idx} className="mb-2 border-b pb-2 last:border-b-0 last:pb-0">
                  <p className="font-medium">{item.menuName} <span className="text-sm text-muted-foreground">× {item.quantity}</span></p>
                  <p className="text-xs text-muted-foreground">{item.storeName || 'Menu tenant'}{item.notes ? ` · catatan: ${item.notes}` : ''}</p>
                  <p className="text-sm">
                    Harga menu {formatRupiah(item.menuPrice)} + fee jastip {formatRupiah(item.jastipFeePerItem)} / unit
                    <span className="ml-2 font-medium">= {formatRupiah(item.lineTotal)}</span>
                  </p>
                </div>
              ))}
              <div className="mt-2 border-t pt-2 text-sm">
                <div className="flex justify-between"><span>Subtotal menu</span><span>{formatRupiah(data.subtotal)}</span></div>
                <div className="flex justify-between"><span>Total fee jastip</span><span>{formatRupiah(data.jastipTotal)}</span></div>
                <div className="flex justify-between text-base font-semibold"><span>Grand total</span><span>{formatRupiah(data.grandTotal)}</span></div>
              </div>
            </section>

            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Pembayaran</h2>
              {(data.payments || []).length === 0 ? <p className="text-sm text-muted-foreground">Belum ada bukti bayar diunggah.</p> : null}
              {(data.payments || []).map((payment) => (
                <article key={payment.id} className="mb-3 rounded-md border p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium">{formatRupiah(payment.amount)} · {payment.senderName}</span>
                    <span className="text-xs uppercase">{payment.status}</span>
                  </div>
                  {payment.customerNote ? <p className="text-muted-foreground">Catatan: {payment.customerNote}</p> : null}
                  {payment.rejectionReason ? <p className="text-danger-fg">Ditolak: {payment.rejectionReason}</p> : null}
                  <p className="text-xs text-muted-foreground">{new Date(payment.submittedAt).toLocaleString('id-ID')}</p>
                  {payment.proofUrl ? (
                    <a href={apiAssetUrl(payment.proofUrl)} target="_blank" rel="noreferrer" className="mt-1 inline-block text-accent-ink underline">
                      Lihat bukti bayar
                    </a>
                  ) : null}
                  {waiting && payment.status === 'SUBMITTED' ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button onClick={() => handleVerify(payment.id)} disabled={verify.isPending} className={btnPrimary}>
                        {verify.isPending ? 'Memverifikasi…' : 'Verifikasi Pembayaran'}
                      </button>
                      <button
                        onClick={() => {
                          if (reason.trim().length < 3) {
                            setMessage({ tone: 'error', text: 'Isi alasan penolakan minimal 3 karakter di kolom alasan di bawah.' });
                            return;
                          }
                          void runAction(() => action.mutateAsync({ orderId: id, type: 'reject', paymentId: payment.id, reason: reason.trim() }), 'Bukti bayar ditolak');
                        }}
                        disabled={action.isPending}
                        className={btnDanger}
                      >
                        Tolak Bukti Bayar
                      </button>
                    </div>
                  ) : null}
                </article>
              ))}
            </section>

            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Bukti Pembelian</h2>
              {data.proofs.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada bukti pembelian.</p> : null}
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {data.proofs.map((proof) => (
                  <a key={proof.id} href={apiAssetUrl(proof.fileUrl)} target="_blank" rel="noreferrer" className="rounded-md border p-2 text-sm">
                    <span className="block underline">{proof.fileName}</span>
                    <span className="text-xs text-muted-foreground">{proof.uploadedBy?.name} · {new Date(proof.createdAt).toLocaleString('id-ID')}</span>
                    {proof.note ? <span className="block text-xs text-muted-foreground">{proof.note}</span> : null}
                  </a>
                ))}
              </div>
            </section>

            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Timeline Status</h2>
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
          </div>

          <aside className="space-y-4">
            <section className="rounded-lg border bg-card p-4">
              <h2 className="mb-2 font-semibold">Aksi</h2>
              {terminal ? <p className="text-sm text-muted-foreground">Order sudah final, tidak ada aksi perubahan status.</p> : null}

              {data.status === 'PAYMENT_VERIFIED' ? (
                <button onClick={() => runAction(() => action.mutateAsync({ orderId: id, type: 'ready' }), 'Order ditandai Siap Diproses')} disabled={action.isPending} className={`${btnPrimary} w-full`}>
                  Tandai Siap Diproses
                </button>
              ) : null}

              {data.status === 'READY_TO_PROCESS' || (data.status === 'IN_PROCESS' && !activeAssignment && data.assignments?.some(a => a.releaseReason === 'ACCOUNT_SUSPENDED')) ? (
                <div className="space-y-3">
                  {data.status === 'IN_PROCESS' && <Notice tone="info">Periksa pembelian sebelum menugaskan pelaksana baru. Jangan beli barang yang sama dua kali.</Notice>}
                  {data.status === 'READY_TO_PROCESS' && !activeAssignment ? (
                    <button onClick={() => runAction(() => action.mutateAsync({ orderId: id, type: 'start' }), 'Order mulai diproses sendiri')} disabled={action.isPending} className={`${btnPrimary} w-full`}>
                      Proses Sendiri
                    </button>
                  ) : null}
                  <div>
                    <label className="mb-1 block text-sm font-medium" htmlFor="assignee">Assign ke Re-Jastiper</label>
                    <select id="assignee" value={assigneeUserId} onChange={(e) => setAssigneeUserId(e.target.value)} className={inputClass}>
                      <option value="">Pilih Re-Jastiper</option>
                      {activeRejastipers.map((member) => (
                        <option key={member.userId} value={member.userId}>{member.user?.name} ({member.user?.email})</option>
                      ))}
                    </select>
                    <button
                      onClick={() => {
                        if (!assigneeUserId) {
                          setMessage({ tone: 'error', text: 'Pilih Re-Jastiper terlebih dahulu' });
                          return;
                        }
                        void runAction(() => action.mutateAsync({ orderId: id, type: 'assign', assigneeUserId, expectedAssignmentId: activeAssignment?.id ?? null }), 'Order di-assign ke Re-Jastiper');
                      }}
                      disabled={action.isPending}
                      className={`${btnSecondary} mt-2 w-full`}
                    >
                      Assign / Reassign
                    </button>
                  </div>
                </div>
              ) : null}

              {!terminal && !waiting ? (
                <div className="mt-3 border-t pt-3">
                  <label className="mb-1 block text-sm font-medium" htmlFor="reason">Alasan (wajib untuk tolak/gagal)</label>
                  <input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} placeholder="Alasan penolakan atau gagal/kadaluarsa" />
                  {waiting && submittedPayment ? (
                    <button
                      onClick={() => {
                        if (reason.trim().length < 3) {
                          setMessage({ tone: 'error', text: 'Alasan minimal 3 karakter' });
                          return;
                        }
                        void runAction(() => action.mutateAsync({ orderId: id, type: 'reject', paymentId: submittedPayment.id, reason: reason.trim() }), 'Bukti bayar ditolak');
                      }}
                      disabled={action.isPending}
                      className={`${btnDanger} mt-2 w-full`}
                    >
                      Tolak Bukti Bayar
                    </button>
                  ) : null}
                  <button
                    onClick={() => {
                      if (reason.trim().length < 3) {
                        setMessage({ tone: 'error', text: 'Alasan minimal 3 karakter' });
                        return;
                      }
                      void runAction(() => action.mutateAsync({ orderId: id, type: 'fail', reason: reason.trim() }), 'Order ditandai Gagal/Kadaluarsa');
                    }}
                    disabled={action.isPending}
                    className={`${btnDanger} mt-2 w-full`}
                  >
                    Tandai Gagal/Kadaluarsa
                  </button>
                </div>
              ) : null}

              {waiting && !submittedPayment ? (
                <div className="mt-3 border-t pt-3">
                  <label className="mb-1 block text-sm font-medium" htmlFor="reason-waiting">Alasan gagal/kadaluarsa</label>
                  <input id="reason-waiting" value={reason} onChange={(e) => setReason(e.target.value)} className={inputClass} />
                  <button
                    onClick={() => {
                      if (reason.trim().length < 3) {
                        setMessage({ tone: 'error', text: 'Alasan minimal 3 karakter' });
                        return;
                      }
                      void runAction(() => action.mutateAsync({ orderId: id, type: 'fail', reason: reason.trim() }), 'Order ditandai Gagal/Kadaluarsa');
                    }}
                    disabled={action.isPending}
                    className={`${btnDanger} mt-2 w-full`}
                  >
                    Tandai Gagal/Kadaluarsa
                  </button>
                </div>
              ) : null}
            </section>

            {data.receipt ? (
              <section className="rounded-lg border bg-card p-4">
                <h2 className="mb-2 font-semibold">Receipt & Resi</h2>
                <p className="text-sm">Receipt: {data.receipt.receiptNumber}</p>
                <p className="text-sm">Resi: {data.resi?.resiNumber}</p>
                <button onClick={downloadReceipt} className={`${btnPrimary} mt-2 w-full`}>Unduh Receipt (PNG)</button>
                {data.resi ? (
                  <p className="mt-2 text-xs text-muted-foreground">QRIS dipakai: {data.qris?.label} ({data.qris?.merchantName || '-'})</p>
                ) : null}
              </section>
            ) : null}

            {activeAssignment ? (
              <section className="rounded-lg border bg-card p-4 text-sm">
                <h2 className="mb-2 font-semibold">Pelaksana Aktif</h2>
                <p>{activeAssignment.assignee?.name} ({activeAssignment.source})</p>
              </section>
            ) : null}

            {data.status === 'IN_PROCESS' || data.status === 'PURCHASE_PROOF_UPLOADED' ? (
              <section className="rounded-lg border bg-card p-4">
                <h2 className="mb-2 font-semibold">Unggah Bukti Pembelian</h2>
                {isSelfAssignment ? (
                  <form onSubmit={handleUpload} className="space-y-2">
                    <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,application/pdf" className="block w-full text-sm" required />
                    <input value={fileNote} onChange={(e) => setFileNote(e.target.value)} placeholder="Catatan (opsional)" className={inputClass} />
                    <button type="submit" disabled={upload.isPending} className={`${btnPrimary} w-full`}>
                      {upload.isPending ? 'Mengunggah…' : 'Unggah Bukti'}
                    </button>
                  </form>
                ) : (
                  <p className="text-sm text-muted-foreground">{activeAssignment ? 'Order dikerjakan Re-Jastiper. Pelaksana yang mengunggah bukti.' : 'Penugasan dilepas. Periksa status pembelian sebelum melanjutkan.'}</p>
                )}
                {data.status === 'PURCHASE_PROOF_UPLOADED' ? (
                  <button
                    onClick={() => runAction(() => action.mutateAsync({ orderId: id, type: 'complete' }), 'Order ditandai Selesai')}
                    disabled={action.isPending}
                    className={`${btnPrimary} mt-3 w-full`}
                  >
                    Tandai Selesai
                  </button>
                ) : null}
              </section>
            ) : null}
          </aside>
        </div>
      </Shell>
    </RequireRole>
  );
}
