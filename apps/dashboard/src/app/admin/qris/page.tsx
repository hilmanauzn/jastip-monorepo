'use client';

import { useRef, useState } from 'react';
import { useActivateQris, useAdminQris, useUploadQris } from '@jastip/api-client';
import { apiAssetUrl, btnPrimary, btnSecondary, ErrorText, inputClass, labelClass, LoadingText, Notice, RequireRole, Shell } from '@/components/Bits';

export default function AdminQrisPage() {
  const qris = useAdminQris();
  const upload = useUploadQris();
  const activate = useActivateQris();
  const fileRef = useRef<HTMLInputElement>(null);
  const [label, setLabel] = useState('QRIS Utama');
  const [merchantName, setMerchantName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const active = (qris.data || []).find((item) => item.isActive);
  const history = (qris.data || []).filter((item) => !item.isActive);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    const file = fileRef.current?.files?.[0];
    if (!file) {
      setError('Pilih gambar QRIS terlebih dahulu');
      return;
    }
    if (file.type !== 'image/jpeg' && file.type !== 'image/png') {
      setError('Pilih gambar QRIS dalam format JPEG atau PNG');
      return;
    }
    if (label.trim().length < 2) {
      setError('Label QRIS wajib diisi');
      return;
    }
    try {
      await upload.mutateAsync({ file, label: label.trim(), merchantName: merchantName.trim() });
      setSuccess('QRIS baru diaktifkan. Order lama tetap memakai snapshot QRIS lamanya.');
      if (fileRef.current) fileRef.current.value = '';
      setMerchantName('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengunggah QRIS');
    }
  }

  async function activateOld(id: string) {
    setError('');
    setSuccess('');
    try {
      await activate.mutateAsync(id);
      setSuccess('QRIS diaktifkan kembali');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal mengaktifkan QRIS');
    }
  }

  return (
    <RequireRole role="admin">
      <Shell role="admin" title="QRIS Tenant">
        {error ? <ErrorText message={error} /> : null}
        {success ? <Notice tone="success">{success}</Notice> : null}
        {qris.isLoading ? <LoadingText /> : null}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">QRIS Aktif</h2>
            {active ? (
              <div className="space-y-2 text-sm">
                <div className="inline-block rounded-md bg-white p-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={apiAssetUrl(active.qrisImageUrl)} alt="QRIS aktif" className="max-h-72 rounded-md" />
                </div>
                <p className="font-medium">{active.label} · {active.merchantName || '-'}</p>
                <p className="text-xs text-muted-foreground">Aktif sejak {new Date(active.createdAt).toLocaleString('id-ID')}</p>
              </div>
            ) : (
              <Notice tone="warning">Belum ada QRIS aktif. Customer belum bisa checkout.</Notice>
            )}
          </section>

          <section className="rounded-lg border bg-card p-4">
            <h2 className="mb-2 font-semibold">Ganti / Unggah QRIS</h2>
            <p className="mb-3 text-xs text-muted-foreground">Mengganti QRIS tidak mengubah order lama yang masih menunggu pembayaran.</p>
            <form onSubmit={submit} className="space-y-2">
              <div>
                <label htmlFor="qris-file" className={labelClass}>Gambar QRIS (JPEG/PNG, maks 5 MB)</label>
                <input id="qris-file" ref={fileRef} type="file" accept="image/jpeg,image/png" className="block w-full text-sm" required />
              </div>
              <div>
                <label htmlFor="qris-label" className={labelClass}>Label</label>
                <input id="qris-label" value={label} onChange={(e) => setLabel(e.target.value)} className={inputClass} required />
              </div>
              <div>
                <label htmlFor="qris-merchant" className={labelClass}>Nama merchant (opsional)</label>
                <input id="qris-merchant" value={merchantName} onChange={(e) => setMerchantName(e.target.value)} className={inputClass} />
              </div>
              <button type="submit" disabled={upload.isPending} className={`${btnPrimary} w-full`}>
                {upload.isPending ? 'Mengunggah…' : 'Unggah & Aktifkan QRIS'}
              </button>
            </form>
          </section>
        </div>

        <section className="mt-4">
          <h2 className="mb-2 font-semibold">Riwayat QRIS</h2>
          {history.length === 0 ? <p className="text-sm text-muted-foreground">Belum ada riwayat QRIS nonaktif.</p> : null}
          <div className="space-y-2">
            {history.map((item) => (
              <article key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card p-3 text-sm">
                <div>
                  <p className="font-medium">{item.label} · {item.merchantName || '-'}</p>
                  <p className="text-xs text-muted-foreground">
                    Aktif {new Date(item.createdAt).toLocaleString('id-ID')}
                    {item.deactivatedAt ? ` · nonaktif ${new Date(item.deactivatedAt).toLocaleString('id-ID')}` : ''}
                  </p>
                </div>
                <button onClick={() => activateOld(item.id)} disabled={activate.isPending} className={btnSecondary}>Aktifkan Kembali</button>
              </article>
            ))}
          </div>
        </section>
      </Shell>
    </RequireRole>
  );
}
