'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useAdminReports } from '@jastip/api-client';
import {
  btnPrimary,
  ErrorText,
  formatRupiah,
  inputClass,
  LoadingText,
  Notice,
  RequireRole,
  Shell,
  StatusBadge,
  labelClass,
} from '@/components/Bits';

const STATUS_ROWS: Array<{ code: string; label: string }> = [
  { code: 'WAITING_PAYMENT', label: 'Menunggu Pembayaran' },
  { code: 'PAYMENT_VERIFIED', label: 'Pembayaran Diverifikasi' },
  { code: 'READY_TO_PROCESS', label: 'Siap Diproses' },
  { code: 'IN_PROCESS', label: 'Diproses' },
  { code: 'PURCHASE_PROOF_UPLOADED', label: 'Bukti Pembelian Diunggah' },
  { code: 'COMPLETED', label: 'Selesai' },
  { code: 'FAILED_EXPIRED', label: 'Gagal/Kadaluarsa' },
];

function todayWib(): { y: number; m: number; d: number } {
  const shifted = new Date(Date.now() + 7 * 60 * 60 * 1000);
  return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate() };
}

function formatDateOnly(parts: { y: number; m: number; d: number }): string {
  return `${String(parts.y).padStart(4, '0')}-${String(parts.m).padStart(2, '0')}-${String(parts.d).padStart(2, '0')}`;
}

function shiftDays(parts: { y: number; m: number; d: number }, delta: number): { y: number; m: number; d: number } {
  const shifted = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + delta));
  return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate() };
}

function formatWibTime(value: string | null): string {
  if (!value) return 'Belum ada aktivitas';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Belum ada aktivitas';
  return `${new Intl.DateTimeFormat('id-ID', {
    timeZone: 'Asia/Jakarta',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date)} WIB`;
}

export default function AdminReportsPage() {
  const today = todayWib();
  const [fromInput, setFromInput] = useState(() => formatDateOnly(shiftDays(today, -29)));
  const [toInput, setToInput] = useState(() => formatDateOnly(today));
  const [applied, setApplied] = useState<{ from?: string; to?: string }>({});
  const [formError, setFormError] = useState('');
  const reports = useAdminReports(applied);

  useEffect(() => {
    const now = todayWib();
    setFromInput(formatDateOnly(shiftDays(now, -29)));
    setToInput(formatDateOnly(now));
  }, []);

  function applyFilter(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (fromInput && toInput && fromInput > toInput) {
      setFormError('Tanggal "Dari" tidak boleh setelah tanggal "Sampai".');
      return;
    }
    setApplied({ from: fromInput || undefined, to: toInput || undefined });
  }

  const data = reports.data;
  const emptyRange = Boolean(data && data.orders.total === 0);
  const rows = data ? [
    ...data.rejastipers,
    { ...data.self, userId: 'self', name: 'Admin Jastiper (SELF)' },
  ] : [];

  return (
    <RequireRole role="admin">
      <Shell
        role="admin"
        title="Laporan"
        actions={
          <Link
            href="/admin/orders"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground hover:bg-secondary"
          >
            Daftar order
          </Link>
        }
      >
        <p className="mb-3 text-sm text-muted-foreground">
          Ringkasan order dan performa Re-Jastiper pada tenant aktif. Angka dihitung ulang server saat filter diterapkan.
        </p>

        <form onSubmit={applyFilter} className="mb-4 rounded-lg border border-border bg-card p-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div>
              <label htmlFor="report-from" className={labelClass}>Dari tanggal</label>
              <input
                id="report-from"
                type="date"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="report-to" className={labelClass}>Sampai tanggal</label>
              <input
                id="report-to"
                type="date"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                className={inputClass}
              />
            </div>
            <button type="submit" disabled={reports.isFetching} className={btnPrimary}>
              {reports.isFetching ? 'Memuat…' : 'Terapkan'}
            </button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Tanggal mengikuti zona Asia/Jakarta (WIB). Rentang default 30 hari terakhir.</p>
          {formError ? (
            <p className="mt-2 text-sm text-danger-fg" role="alert">{formError}</p>
          ) : null}
        </form>

        {reports.isLoading ? <LoadingText label="Memuat laporan…" /> : null}
        {reports.isError ? (
          <ErrorText message={reports.error instanceof Error ? reports.error.message : 'Gagal memuat laporan. Coba lagi.'} />
        ) : null}

        {data ? (
          <div className="space-y-4">
            <p className="text-xs text-muted-foreground code-mono">
              Periode {data.range.from} s.d. {data.range.to} ({data.range.timezone})
            </p>

            {emptyRange ? (
              <Notice tone="info">
                Belum ada order pada rentang tanggal ini. Angka di bawah ditampilkan nol.
              </Notice>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-sm text-muted-foreground">Total order</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{data.orders.total}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-sm text-muted-foreground">Order selesai</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{data.orders.byStatus.COMPLETED ?? 0}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-sm text-muted-foreground">Nilai order selesai</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{formatRupiah(data.orders.completedGrandTotal)}</p>
              </div>
              <div className="rounded-lg border border-border bg-card p-4">
                <p className="text-sm text-muted-foreground">Total fee jastip selesai</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">{formatRupiah(data.orders.completedJastipTotal)}</p>
              </div>
            </div>

            <section className="rounded-lg border border-border bg-card p-4">
              <h2 className="mb-3 text-lg font-bold">Ringkasan order per status</h2>
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {STATUS_ROWS.map((status) => (
                  <li
                    key={status.code}
                    className="flex items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2"
                  >
                    <StatusBadge status={status.code} label={status.label} />
                    <span className="text-lg font-bold tabular-nums">{data.orders.byStatus[status.code] ?? 0}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-lg border border-border bg-card p-4">
              <h2 className="mb-3 text-lg font-bold">Performa Re-Jastiper</h2>
              {data.rejastipers.length === 0 && (
                <p className="py-4 text-sm text-muted-foreground">Belum ada membership Re-Jastiper aktif di tenant ini.</p>
              )}
              <ul className="space-y-3 text-sm md:hidden">
                {rows.map((row) => (
                  <li key={row.userId} className="rounded-md border p-3 last:bg-secondary">
                    <h3 className="break-words font-semibold">{row.name}</h3>
                    <dl className="mt-2 grid grid-cols-[auto_1fr] gap-2 tabular-nums">
                      <dt className="text-muted-foreground">Order selesai</dt>
                      <dd className="text-right">{row.completedOrders}</dd>
                      <dt className="text-muted-foreground">Order aktif</dt>
                      <dd className="text-right">{row.activeOrders}</dd>
                      <dt className="text-muted-foreground">Terakhir aktif</dt>
                      <dd className="text-right">{formatWibTime(row.lastActiveAt)}</dd>
                    </dl>
                  </li>
                ))}
              </ul>
              <div className="hidden md:block">
                <table className="w-full border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-xs text-muted-foreground">
                      <th className="py-2 pr-3 font-semibold">Re-Jastiper</th>
                      <th className="py-2 pr-3 text-right font-semibold">Order selesai</th>
                      <th className="py-2 pr-3 text-right font-semibold">Order aktif</th>
                      <th className="py-2 font-semibold">Terakhir aktif</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((row) => (
                      <tr key={row.userId} className="border-b last:border-b-0 last:bg-secondary">
                        <td className="max-w-[220px] break-words py-3 pr-3 font-semibold">{row.name}</td>
                        <td className="py-3 pr-3 text-right tabular-nums">{row.completedOrders}</td>
                        <td className="py-3 pr-3 text-right tabular-nums">{row.activeOrders}</td>
                        <td className="py-3 text-muted-foreground">{formatWibTime(row.lastActiveAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Tidak menampilkan data pribadi customer. Laporan bersifat baca saja.
              </p>
            </section>
          </div>
        ) : null}
      </Shell>
    </RequireRole>
  );
}
