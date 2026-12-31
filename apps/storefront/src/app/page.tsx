'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useStorefrontCatalog, useStorefrontContext } from '@jastip/api-client';
import { ErrorBox, Loading, Money, Shell, useStoredCartCount } from '@/components/Bits';
import { apiUrl } from '@/lib/download';
import { cartTotals, formatRupiah, readCart, writeCart, type CartItem } from '@/lib/cart';
import { useQueryClient } from '@tanstack/react-query';

export default function CatalogPage() {
  const queryClient = useQueryClient();
  const context = useStorefrontContext();
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const catalog = useStorefrontCatalog({ q: search || undefined, category: category || undefined });
  const cartCount = useStoredCartCount();
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    const sync = () => setCart(readCart());
    sync();
    window.addEventListener('jastip-cart-updated', sync);
    return () => window.removeEventListener('jastip-cart-updated', sync);
  }, []);

  const totals = useMemo(() => cartTotals(cart), [cart]);
  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const item of catalog.data || []) if (item.category) set.add(item.category);
    return [...set];
  }, [catalog.data]);

  function addToCart(item: NonNullable<typeof catalog.data>[number]) {
    const current = readCart();
    const existing = current.find((line) => line.menuId === item.menuId);
    if (existing) existing.quantity += 1;
    else
      current.push({
        menuId: item.menuId,
        name: item.name,
        storeName: item.store?.name ?? null,
        price: item.price,
        jastipFeePerItem: item.jastipFeePerItem,
        quantity: 1,
        notes: '',
      });
    writeCart(current);
  }

  if (context.isLoading) return <Shell><Loading /></Shell>;
  if (context.isError) {
    return (
      <Shell>
        <ErrorBox message="Tenant tidak ditemukan atau sedang nonaktif." onRetry={() => context.refetch()} />
      </Shell>
    );
  }
  const tenant = context.data;

  return (
    <Shell title={tenant?.name || 'Jastip'}>
      <section className="mb-4 rounded-lg border bg-card p-4">
        <div className="flex items-start gap-3">
          {tenant?.logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={apiUrl(tenant.logoUrl)} alt={`Logo ${tenant.name}`} className="h-14 w-14 rounded-md object-cover" />
          ) : null}
          <div>
            <h1 className="text-xl font-semibold">{tenant?.name}</h1>
            {tenant?.description ? <p className="mt-1 text-sm text-muted-foreground">{tenant.description}</p> : null}
            {tenant?.contactWhatsapp ? (
              <a href={`https://wa.me/${tenant.contactWhatsapp.replace(/[^\d]/g, '')}`} className="mt-2 inline-block text-sm text-accent-ink underline">
                Hubungi WhatsApp
              </a>
            ) : null}
          </div>
        </div>
        {tenant && !tenant.qrisReady ? (
          <p className="mt-3 rounded-md bg-warning-bg p-3 text-sm text-warning-foreground">
            Pemesanan belum dibuka: tenant belum memiliki QRIS aktif.
          </p>
        ) : null}
      </section>

      <div className="mb-3 flex flex-col gap-2 sm:flex-row">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari menu"
          className="min-h-[48px] flex-1 rounded-md border bg-card px-3"
          aria-label="Cari menu"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="min-h-[48px] rounded-md border bg-card px-3"
          aria-label="Filter kategori"
        >
          <option value="">Semua kategori</option>
          {categories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {catalog.isLoading ? <Loading /> : null}
      {catalog.isError ? (
        <ErrorBox message="Gagal memuat katalog. Coba lagi." onRetry={() => queryClient.invalidateQueries({ queryKey: ['storefront', 'catalog'] })} />
      ) : null}
      {catalog.data && catalog.data.length === 0 ? (
        <div className="rounded-lg border bg-card p-6 text-center text-sm text-muted-foreground">
          Tenant belum memiliki menu etalase.
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {(catalog.data || []).map((item) => (
          <article key={item.menuId} className="rounded-lg border bg-card p-3">
            <div className="flex gap-3">
              {item.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={apiUrl(item.imageUrl)} alt={item.name} className="h-20 w-20 shrink-0 rounded-md object-cover" />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">{item.store?.name || 'Menu tenant'}{item.category ? ` · ${item.category}` : ''}</p>
                <h2 className="font-semibold">{item.name}</h2>
                {item.description ? <p className="mt-1 text-sm text-muted-foreground">{item.description}</p> : null}
                <p className="mt-2 text-sm">Harga menu: <strong><Money value={item.price} /></strong></p>
                <p className="text-sm text-muted-foreground">Fee jastip/unit: <Money value={item.jastipFeePerItem} /></p>
              </div>
            </div>
            <button
              onClick={() => addToCart(item)}
              disabled={!tenant?.qrisReady || !item.isAvailable}
              className="mt-3 min-h-[48px] w-full rounded-md bg-primary px-4 font-medium text-primary-foreground disabled:opacity-50"
            >
              Tambah ke Keranjang
            </button>
          </article>
        ))}
      </div>

      {totals.count > 0 ? (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t bg-card p-3">
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-medium">{cartCount} item · <Money value={totals.grandTotal} /></p>
              <p className="text-xs text-muted-foreground">Subtotal {formatRupiah(totals.subtotal)} + fee {formatRupiah(totals.jastipTotal)}</p>
            </div>
            <Link href="/cart" className="inline-flex min-h-[48px] items-center rounded-md bg-primary px-4 font-medium text-primary-foreground">
              Lihat Keranjang
            </Link>
          </div>
        </div>
      ) : null}
    </Shell>
  );
}
