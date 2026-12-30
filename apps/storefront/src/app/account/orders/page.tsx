'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCustomerLogout, useCustomerMe, useCustomerOrders } from '@jastip/api-client';
import { ErrorBox, Loading, Money, Shell } from '@/components/Bits';

export default function CustomerOrdersPage() {
  const router = useRouter();
  const me = useCustomerMe();
  const orders = useCustomerOrders();
  const logout = useCustomerLogout();

  if (me.isLoading) return <Shell><Loading /></Shell>;
  if (me.isError) {
    return (
      <Shell title="Riwayat Order">
        <div className="rounded-lg border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">Silakan masuk untuk melihat riwayat order.</p>
          <Link href="/account/login" className="mt-3 inline-flex min-h-[48px] items-center rounded-md bg-primary px-4 font-medium text-primary-foreground">Masuk</Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell title={me.data?.tenant.name || 'Riwayat Order'}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold">Riwayat Order</h1>
          <p className="text-sm text-muted-foreground">Masuk sebagai {me.data?.customer.name}</p>
        </div>
        <button
          onClick={async () => {
            await logout.mutateAsync();
            router.push('/account/login');
          }}
          className="min-h-[48px] rounded-md border px-3 text-sm"
        >
          Keluar
        </button>
      </div>

      {orders.isLoading ? <Loading /> : null}
      {orders.isError ? <ErrorBox message="Gagal memuat riwayat order." onRetry={() => orders.refetch()} /> : null}
      {orders.data && orders.data.length === 0 ? (
        <div className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">
          Belum ada order di akun ini.
          <div className="mt-3">
            <Link href="/" className="inline-flex min-h-[48px] items-center rounded-md bg-primary px-4 font-medium text-primary-foreground">Mulai Belanja</Link>
          </div>
        </div>
      ) : null}

      <div className="space-y-3">
        {(orders.data || []).map((order) => (
          <Link key={order.id} href={`/account/orders/${order.id}`} className="block rounded-lg border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">{order.orderNumber}</p>
              <span className="rounded-full bg-secondary px-2 py-1 text-xs">{order.statusLabel}</span>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{new Date(order.createdAt).toLocaleString('id-ID')}</p>
            <p className="mt-1 text-sm"><Money value={order.grandTotal} /></p>
            {order.resiNumber ? <p className="text-xs text-muted-foreground">Resi: {order.resiNumber}</p> : null}
          </Link>
        ))}
      </div>
    </Shell>
  );
}
