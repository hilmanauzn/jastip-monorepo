'use client';

import Link from 'next/link';
import { useAdminSummary } from '@jastip/api-client';
import { btnPrimary, ErrorText, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function AdminDashboardPage() {
  const summary = useAdminSummary();
  return (
    <RequireRole role="admin">
      <Shell role="admin" title="Dashboard Admin Jastiper">
        {summary.isLoading ? <LoadingText /> : null}
        {summary.isError ? <ErrorText message={summary.error instanceof Error ? summary.error.message : 'Gagal memuat ringkasan'} /> : null}
        {summary.data ? (
          <div className="space-y-4">
            {summary.data.qrisActiveCount === 0 ? (
              <Notice tone="warning">
                QRIS belum aktif. Customer belum bisa checkout.{' '}
                <Link href="/admin/qris" className="underline">Atur QRIS</Link>
              </Notice>
            ) : null}
            {summary.data.menuCount === 0 ? (
              <Notice tone="warning">
                Etalase menu masih kosong.{' '}
                <Link href="/admin/menus" className="underline">Kelola Menu</Link>
              </Notice>
            ) : null}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Card label="Menunggu Pembayaran" value={summary.data.counts.waitingPayment} href="/admin/orders?status=WAITING_PAYMENT" />
              <Card label="Bukti Bayar Perlu Verifikasi" value={summary.data.counts.submittedPayments} href="/admin/orders?status=WAITING_PAYMENT" />
              <Card label="Pembayaran Diverifikasi" value={summary.data.counts.paymentVerified} href="/admin/orders?status=PAYMENT_VERIFIED" />
              <Card label="Siap Diproses" value={summary.data.counts.readyToProcess} href="/admin/orders?status=READY_TO_PROCESS" />
              <Card label="Diproses" value={summary.data.counts.inProcess} href="/admin/orders?status=IN_PROCESS" />
              <Card label="Bukti Pembelian Diunggah" value={summary.data.counts.proofUploaded} href="/admin/orders?status=PURCHASE_PROOF_UPLOADED" />
              <Card label="Selesai Hari Ini" value={summary.data.counts.completedToday} href="/admin/orders?status=COMPLETED" />
              <Card label="Order Hari Ini" value={summary.data.counts.ordersToday} href="/admin/orders" />
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/admin/orders" className={btnPrimary}>Lihat Semua Order</Link>
              <Link href="/admin/menus" className={btnPrimary}>Kelola Menu</Link>
              <Link href="/admin/qris" className={btnPrimary}>Kelola QRIS</Link>
            </div>
          </div>
        ) : null}
      </Shell>
    </RequireRole>
  );
}

function Card({ label, value, href }: { label: string; value: number; href: string }) {
  return (
    <Link href={href} className="block rounded-lg border bg-card p-4 hover:bg-secondary">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </Link>
  );
}
