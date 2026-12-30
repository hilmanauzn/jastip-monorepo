'use client';

import { useState } from 'react';
import { useTrackingVerify, useTrackingOrder } from '@jastip/api-client';
import { ErrorBox, Loading, Shell } from '@/components/Bits';
import { TrackingView } from '@/components/TrackingView';

export default function TrackingTokenPage({ params }: { params: { trackingToken: string } }) {
  const { trackingToken } = params;
  const [phone, setPhone] = useState('');
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [error, setError] = useState('');
  const verify = useTrackingVerify();
  const order = useTrackingOrder(accessToken);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (!phone.trim()) {
      setError('Nomor HP/WhatsApp wajib diisi');
      return;
    }
    try {
      const result = await verify.mutateAsync({ trackingToken, phone: phone.trim() });
      setAccessToken(result.trackingAccessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verifikasi gagal');
    }
  }

  return (
    <Shell title="Lacak Order">
      <h1 className="mb-3 text-xl font-semibold">Lacak Order</h1>
      {!accessToken ? (
        <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-4">
          <p className="text-sm text-muted-foreground">Masukkan nomor HP/WhatsApp yang dipakai saat order untuk melihat data.</p>
          <div>
            <label htmlFor="phone" className="mb-1 block text-sm font-medium">Nomor HP/WhatsApp</label>
            <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08123456789" className="min-h-[48px] w-full rounded-md border px-3" required />
          </div>
          {error ? <p className="text-sm text-destructive" role="alert">{error}</p> : null}
          <button type="submit" disabled={verify.isPending} className="min-h-[48px] w-full rounded-md bg-primary px-4 font-medium text-primary-foreground disabled:opacity-60">
            {verify.isPending ? 'Memeriksa…' : 'Lanjutkan'}
          </button>
        </form>
      ) : order.isLoading ? (
        <Loading />
      ) : order.isError || !order.data ? (
        <ErrorBox message="Data tracking tidak ditemukan." onRetry={() => order.refetch()} />
      ) : (
        <TrackingView order={order.data} trackingToken={accessToken} />
      )}
    </Shell>
  );
}
