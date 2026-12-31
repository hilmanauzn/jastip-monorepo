'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { ErrorBox, Loading, Money, Shell } from '@/components/Bits';
import { cartTotals, formatRupiah, readCart, writeCart, type CartItem } from '@/lib/cart';
import { useStorefrontContext } from '@jastip/api-client';

export default function CartPage() {
  const [items, setItems] = useState<CartItem[] | null>(null);
  const context = useStorefrontContext();

  useEffect(() => {
    setItems(readCart());
    const sync = () => setItems(readCart());
    window.addEventListener('jastip-cart-updated', sync);
    return () => window.removeEventListener('jastip-cart-updated', sync);
  }, []);

  const totals = useMemo(() => cartTotals(items || []), [items]);

  function update(menuId: string, quantity: number) {
    const current = readCart();
    const next = quantity <= 0
      ? current.filter((item) => item.menuId !== menuId)
      : current.map((item) => (item.menuId === menuId ? { ...item, quantity } : item));
    writeCart(next);
    setItems(next);
  }

  if (context.isLoading || items === null) return <Shell><Loading /></Shell>;
  if (context.isError) return <Shell><ErrorBox message="Tenant tidak ditemukan." onRetry={() => context.refetch()} /></Shell>;

  return (
    <Shell title={context.data?.name || 'Keranjang'}>
      <h1 className="mb-3 text-xl font-semibold">Keranjang</h1>
      {items.length === 0 ? (
        <div className="rounded-lg border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">Keranjang masih kosong.</p>
          <Link href="/checkout" className="mt-3 flex min-h-[48px] items-center justify-center font-medium text-accent-ink underline">
            Periksa pesanan tertunda
          </Link>
          <Link href="/" className="mt-3 inline-flex min-h-[48px] items-center rounded-md bg-primary px-4 font-medium text-primary-foreground">
            Kembali ke Katalog
          </Link>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {items.map((item) => (
              <article key={item.menuId} className="rounded-lg border bg-card p-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-muted-foreground">{item.storeName || 'Menu tenant'}</p>
                    <h2 className="font-semibold">{item.name}</h2>
                    <p className="mt-1 text-sm">Harga menu: <Money value={item.price} /></p>
                    <p className="text-sm text-muted-foreground">Fee jastip/unit: <Money value={item.jastipFeePerItem} /></p>
                  </div>
                  <button onClick={() => update(item.menuId, 0)} className="min-h-[48px] px-2 text-sm text-danger-fg underline">
                    Hapus
                  </button>
                </div>
                <div className="mt-2 flex items-center gap-3">
                  <button onClick={() => update(item.menuId, item.quantity - 1)} className="min-h-[48px] min-w-[48px] rounded-md border font-semibold" aria-label="Kurangi jumlah">−</button>
                  <span className="w-8 text-center">{item.quantity}</span>
                  <button onClick={() => update(item.menuId, item.quantity + 1)} className="min-h-[48px] min-w-[48px] rounded-md border font-semibold" aria-label="Tambah jumlah">+</button>
                  <span className="ml-auto text-sm font-medium"><Money value={(item.price + item.jastipFeePerItem) * item.quantity} /></span>
                </div>
              </article>
            ))}
          </div>

          <section className="mt-4 rounded-lg border bg-card p-4 text-sm">
            <div className="flex justify-between"><span>Subtotal menu</span><span><Money value={totals.subtotal} /></span></div>
            <div className="mt-1 flex justify-between"><span>Total fee jastip</span><span><Money value={totals.jastipTotal} /></span></div>
            <div className="mt-2 flex justify-between border-t pt-2 text-base font-semibold"><span>Grand total</span><span><Money value={totals.grandTotal} /></span></div>
            <p className="mt-2 text-xs text-muted-foreground">Total final dihitung ulang server saat order dibuat.</p>
          </section>

          {context.data && !context.data.qrisReady ? (
            <p className="mt-3 rounded-md bg-warning-bg p-3 text-sm text-warning-foreground">
              Pemesanan belum dibuka karena QRIS tenant belum aktif.
            </p>
          ) : null}

          <Link
            href="/checkout"
            aria-disabled={!context.data?.qrisReady}
            className={`mt-4 inline-flex min-h-[48px] w-full items-center justify-center rounded-md px-4 font-medium text-primary-foreground ${
              context.data?.qrisReady ? 'bg-primary' : 'pointer-events-none bg-muted'
            }`}
          >
            Lanjut ke Checkout ({formatRupiah(totals.grandTotal)})
          </Link>
        </>
      )}
    </Shell>
  );
}
