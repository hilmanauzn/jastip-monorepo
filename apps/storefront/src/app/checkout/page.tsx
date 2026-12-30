'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { tokenStore, useCreateStorefrontOrder, useCustomerMe, useStorefrontContext } from '@jastip/api-client';
import { CustomerSessionInvalid, ErrorBox, hasInvalidSession, Loading, Money, Shell } from '@/components/Bits';
import { cartTotals, clearCart, readCart, type CartItem } from '@/lib/cart';

export default function CheckoutPage() {
  const router = useRouter();
  const context = useStorefrontContext();
  const customer = useCustomerMe();
  const createOrder = useCreateStorefrontOrder();
  const [items, setItems] = useState<CartItem[] | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [prefilled, setPrefilled] = useState(false);

  useEffect(() => {
    setItems(readCart());
  }, []);

  useEffect(() => {
    if (customer.data && !prefilled) {
      setName(customer.data.customer.name);
      setPhone(customer.data.customer.phone);
      setPrefilled(true);
    }
  }, [customer.data, prefilled]);

  const totals = useMemo(() => cartTotals(items || []), [items]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setFormError('');
    if (!name.trim() || name.trim().length < 2) {
      setFormError('Nama wajib diisi minimal 2 karakter');
      return;
    }
    if (!phone.trim()) {
      setFormError('Nomor HP/WhatsApp wajib diisi');
      return;
    }
    if (!items || items.length === 0) {
      setFormError('Keranjang kosong');
      return;
    }
    try {
      const result = await createOrder.mutateAsync({
        items: items.map((item) => ({
          menuId: item.menuId,
          quantity: item.quantity,
          notes: item.notes || null,
        })),
        customer: { name: name.trim(), phone: phone.trim(), note: note.trim() || null },
      });
      clearCart();
      router.push(`/order/${result.accessToken}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal membuat order');
    }
  }

  if (context.isLoading || items === null) return <Shell><Loading /></Shell>;
  if (hasInvalidSession(customer.error) || hasInvalidSession(createOrder.error) || (!tokenStore.getCustomerAccess() && tokenStore.getCustomerRefresh())) {
    return <Shell><CustomerSessionInvalid /></Shell>;
  }
  if (customer.isError) return <Shell><ErrorBox message="Gagal memuat akun." onRetry={() => customer.refetch()} /></Shell>;
  if (tokenStore.getCustomerAccess() && !customer.data) return <Shell><Loading /></Shell>;
  if (context.isError) return <Shell><ErrorBox message="Tenant tidak ditemukan." onRetry={() => context.refetch()} /></Shell>;

  if (items.length === 0) {
    return (
      <Shell title={context.data?.name}>
        <div className="rounded-lg border bg-card p-6 text-center">
          <p className="text-sm text-muted-foreground">Keranjang kosong. Pilih menu terlebih dahulu.</p>
          <Link href="/" className="mt-3 inline-flex min-h-[48px] items-center rounded-md bg-primary px-4 font-medium text-primary-foreground">Ke Katalog</Link>
        </div>
      </Shell>
    );
  }

  return (
    <Shell title={context.data?.name || 'Checkout'}>
      <h1 className="mb-3 text-xl font-semibold">Checkout</h1>
      <section className="mb-4 rounded-lg border bg-card p-4 text-sm">
        {items.map((item) => (
          <div key={item.menuId} className="mb-2 flex justify-between gap-2">
            <span>{item.name} × {item.quantity}<br /><span className="text-xs text-muted-foreground">menu <Money value={item.price} /> + fee <Money value={item.jastipFeePerItem} /></span></span>
            <span><Money value={(item.price + item.jastipFeePerItem) * item.quantity} /></span>
          </div>
        ))}
        <div className="mt-2 border-t pt-2">
          <div className="flex justify-between"><span>Subtotal menu</span><span><Money value={totals.subtotal} /></span></div>
          <div className="flex justify-between"><span>Total fee jastip</span><span><Money value={totals.jastipTotal} /></span></div>
          <div className="mt-1 flex justify-between font-semibold"><span>Grand total</span><span><Money value={totals.grandTotal} /></span></div>
        </div>
      </section>

      <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">Nama</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} className="min-h-[48px] w-full rounded-md border px-3" required />
        </div>
        <div>
          <label htmlFor="phone" className="mb-1 block text-sm font-medium">Nomor HP/WhatsApp</label>
          <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08123456789" className="min-h-[48px] w-full rounded-md border px-3" required />
        </div>
        <div>
          <label htmlFor="note" className="mb-1 block text-sm font-medium">Catatan order (opsional)</label>
          <textarea id="note" value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="w-full rounded-md border px-3 py-2" />
        </div>
        {!customer.data ? (
          <p className="text-xs text-muted-foreground">
            Checkout sebagai guest. Punya akun? <Link href="/account/login" className="text-accent-ink underline">Masuk</Link> atau <Link href="/account/register" className="text-accent-ink underline">buat akun</Link>.
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">Login sebagai {customer.data.customer.name} · order akan terhubung ke akun.</p>
        )}
        {formError ? <p className="text-sm text-danger-fg" role="alert">{formError}</p> : null}
        <button type="submit" disabled={createOrder.isPending} className="min-h-[48px] w-full rounded-md bg-primary px-4 font-medium text-primary-foreground disabled:opacity-60">
          {createOrder.isPending ? 'Memproses…' : 'Buat Order'}
        </button>
      </form>
    </Shell>
  );
}
