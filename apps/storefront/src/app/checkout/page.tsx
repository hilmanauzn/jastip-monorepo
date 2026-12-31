'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { ApiError, checkSession, storefrontApi, tokenStore, useCustomerMe, useStorefrontContext, type CustomerDto } from '@jastip/api-client';
import { CustomerSessionInvalid, ErrorBox, hasInvalidSession, Loading, Money, Shell } from '@/components/Bits';
import { cartSnapshot, cartTotals, checkoutScope, takeCart, type CartSnapshot } from '@/lib/cart';

const pendingOrder = z.object({
  attemptKey: z.string().regex(/^[0-9a-f]{64}$/),
  items: z.array(z.object({
    menuId: z.string(),
    name: z.string(),
    storeName: z.string().nullable().default(null),
    price: z.number(),
    jastipFeePerItem: z.number(),
    quantity: z.number(),
    notes: z.string().default(''),
  })).min(1),
  name: z.string(),
  phone: z.string(),
  note: z.string(),
});

const savedOrder = pendingOrder.extend({
  original: pendingOrder.optional(),
  result: z.object({ orderId: z.string().min(1), accessToken: z.string().min(1) }).optional(),
});

type PendingOrder = z.infer<typeof savedOrder>;

function newAttemptKey() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), byte => byte.toString(16).padStart(2, '0')).join('');
}

export default function CheckoutPage() {
  const context = useStorefrontContext();
  const customer = useCustomerMe();
  const signedIn = Boolean(tokenStore.getCustomerAccess());
  const account = signedIn ? customer.data?.customer : undefined;

  if (hasInvalidSession(customer.error) || (!signedIn && tokenStore.getCustomerRefresh())) {
    return <Shell><CustomerSessionInvalid /></Shell>;
  }
  if (customer.isError) return <Shell><ErrorBox message="Gagal memuat akun." onRetry={() => customer.refetch()} /></Shell>;
  if (context.isError) return <Shell><ErrorBox message="Tenant tidak ditemukan." onRetry={() => context.refetch()} /></Shell>;
  if (!context.data || (signedIn && !account)) return <Shell><Loading /></Shell>;
  if (account && customer.data?.tenant.id !== context.data.tenantId) return <Shell><CustomerSessionInvalid /></Shell>;

  const scope = checkoutScope(context.data.tenantId, account?.id);
  return (
    <Shell title={context.data.name}>
      <CheckoutForm key={scope} scope={scope} account={account} />
    </Shell>
  );
}

function CheckoutForm({ scope, account }: { scope: string; account?: CustomerDto }) {
  const router = useRouter();
  const [cart, setCart] = useState<CartSnapshot | null>(null);
  const [pending, setPending] = useState<PendingOrder | null>(null);
  const [confirmGuest, setConfirmGuest] = useState(false);
  const [correction, setCorrection] = useState<PendingOrder | null>(null);
  const [choices, setChoices] = useState<Awaited<ReturnType<typeof storefrontApi.catalog>>>([]);
  const [name, setName] = useState(account?.name ?? '');
  const [phone, setPhone] = useState(account?.phone ?? '');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState('');
  const [invalidSession, setInvalidSession] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);
  const session = useRef<string>();
  const savedAttempt = useRef<string | null>(null);

  useEffect(() => {
    try {
      session.current = checkSession('customer');
      const saved = sessionStorage.getItem(scope);
      savedAttempt.current = saved;
      if (saved && !account) setConfirmGuest(true);
      else if (saved) loadPending(saved);
      setCart(cartSnapshot());
    } catch {
      setFormError('Pesanan tersimpan tidak bisa dibaca. Muat ulang halaman ini.');
    }
  }, [scope]);

  function loadPending(saved: string) {
    const order = savedOrder.parse(JSON.parse(saved));
    setPending(order);
    setName(order.name);
    setPhone(order.phone);
    setNote(order.note);
    setCorrection(null);
    setConfirmGuest(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting.current || !cart) return;
    setFormError('');
    if (name.trim().length < 2) {
      setFormError('Nama wajib diisi minimal 2 karakter');
      return;
    }
    if (correction?.items.some(item => !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999)) {
      setFormError('Jumlah setiap menu harus antara 1 dan 999.');
      return;
    }
    if (!phone.trim()) {
      setFormError('Nomor HP/WhatsApp wajib diisi');
      return;
    }
    submitting.current = true;
    setBusy(true);
    try {
      const original = pending ?? savedOrder.parse({ attemptKey: newAttemptKey(), items: cart.items, name, phone, note });
      const order = correction ? { ...correction, name, phone, note, original: original.original ?? pendingOrder.parse(original) } : original;
      checkSession('customer', session.current);
      if (sessionStorage.getItem(scope) !== savedAttempt.current) {
        setFormError('Pesanan tersimpan berubah. Muat ulang halaman ini.');
        return;
      }
      if (original.result) {
        router.push(`/order/${original.result.accessToken}`);
        return;
      }
      if (!pending) {
        const saved = JSON.stringify(order);
        sessionStorage.setItem(scope, saved);
        savedAttempt.current = saved;
        if (!takeCart(cart)) {
          sessionStorage.removeItem(scope);
          savedAttempt.current = null;
          setCart(cartSnapshot());
          setFormError('Keranjang berubah. Periksa isinya sebelum membuat pesanan.');
          return;
        }
        setPending(order);
      }
      if (correction) {
        const saved = JSON.stringify(order);
        sessionStorage.setItem(scope, saved);
        savedAttempt.current = saved;
        setPending(order);
        setCorrection(null);
      }
      const result = await storefrontApi.createOrder({
        attemptKey: order.attemptKey,
        items: order.items.map(item => ({ menuId: item.menuId, quantity: item.quantity, notes: item.notes || null })),
        customer: { name: order.name.trim(), phone: order.phone.trim(), note: order.note.trim() || null },
      });
      checkSession('customer', session.current);
      if (typeof result?.accessToken !== 'string' || !result.accessToken || !result.orderId) {
        setFormError('Tautan pesanan belum diterima. Coba lagi di halaman ini.');
        return;
      }
      if (sessionStorage.getItem(scope) !== savedAttempt.current) return;
      const confirmed = { ...order, result: { orderId: result.orderId, accessToken: result.accessToken } };
      const saved = JSON.stringify(confirmed);
      sessionStorage.setItem(scope, saved);
      savedAttempt.current = saved;
      setPending(confirmed);
      setCorrection(null);
      router.push(`/order/${result.accessToken}`);
    } catch (err) {
      if (hasInvalidSession(err) || (err instanceof ApiError && err.code === 'SESSION_CHANGED')) {
        setInvalidSession(true);
        return;
      }
      if (err instanceof ApiError && (err.status === 400 || err.code === 'QRIS_NOT_READY') && savedAttempt.current) {
        setCorrection(savedOrder.parse(JSON.parse(savedAttempt.current)));
        if (err.code === 'ITEM_UNAVAILABLE') {
          storefrontApi.catalog().then(setChoices).catch(() => setFormError('Katalog belum tersedia. Coba lagi.'));
        }
      }
      if (err instanceof ApiError && err.code === 'CHECKOUT_CONFLICT' && savedAttempt.current) {
        const previous = savedOrder.parse(JSON.parse(savedAttempt.current)).original;
        if (previous) {
          const saved = JSON.stringify(previous);
          sessionStorage.setItem(scope, saved);
          savedAttempt.current = saved;
          loadPending(saved);
          setChoices([]);
          setFormError('Data awal mungkin sudah diproses. Coba lagi dengan data awal untuk membuka pesanan.');
          return;
        }
      }
      setFormError(err instanceof ApiError ? err.message : 'Pesanan belum bisa diproses. Muat ulang halaman ini.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (invalidSession) return <CustomerSessionInvalid />;
  if (!cart) return formError ? <ErrorBox message={formError} /> : <Loading />;
  if (confirmGuest) return (
    <div className="rounded-lg border bg-card p-4 text-sm">
      <p>Ada pesanan tamu di tab ini. Buka hanya jika pesanan itu milik Anda.</p>
      <button type="button" className="mt-3 min-h-[48px] cursor-pointer rounded-md bg-primary px-4 font-medium text-primary-foreground hover:bg-primary-hover" onClick={() => {
        try {
          if (savedAttempt.current && sessionStorage.getItem(scope) === savedAttempt.current) {
            loadPending(savedAttempt.current);
            return;
          }
        } catch {
          setFormError('Pesanan tersimpan tidak bisa dibaca. Muat ulang halaman ini.');
          return;
        }
        setFormError('Pesanan tersimpan berubah. Muat ulang halaman ini.');
      }}>Buka pesanan tamu</button>
      {formError && <p role="alert" className="mt-2 text-danger-fg">{formError}</p>}
    </div>
  );
  const items = correction?.items ?? pending?.items ?? cart.items;
  const readOnly = busy || Boolean(pending && !correction);
  const totals = cartTotals(items);
  if (items.length === 0) {
    return (
      <div className="rounded-lg border bg-card p-6 text-center">
        {formError && <p role="alert" className="mb-2 text-sm text-danger-fg">{formError}</p>}
        <p className="text-sm text-muted-foreground">Keranjang kosong. Pilih menu terlebih dahulu.</p>
        <Link href="/" className="mt-3 inline-flex min-h-[48px] items-center rounded-md bg-primary px-4 font-medium text-primary-foreground">Ke Katalog</Link>
      </div>
    );
  }

  return (
    <>
      <h1 className="mb-3 text-xl font-semibold">Checkout</h1>
      {pending && !busy && (
        <p data-testid="checkout-recovery" role="status" className="mb-3 text-sm">
          {pending.result ? 'Pesanan sudah dibuat. Buka kembali halaman pesanan.' : correction
            ? 'Perbaiki data pesanan. Keranjang baru tidak berubah.'
            : 'Status pesanan ini belum pasti. Coba lagi dengan data yang sama. Isi keranjang baru tidak berubah.'}
        </p>
      )}
      <section className="mb-4 rounded-lg border bg-card p-4 text-sm">
        {items.map((item) => (
          <div key={item.menuId} className="mb-2 flex justify-between gap-2">
            <span className="min-w-0 break-words">{item.name} × {item.quantity}<br /><span className="text-xs text-muted-foreground">menu <Money value={item.price} /> + fee <Money value={item.jastipFeePerItem} /></span></span>
            <div className="min-w-0 break-words text-right">
              <Money value={(item.price + item.jastipFeePerItem) * item.quantity} />
              {correction && (
                <label className="mt-2 block text-left">
                  Jumlah
                  <input type="number" min={1} max={999} disabled={busy} className="block min-h-[48px] w-full rounded-md border bg-card px-2" value={item.quantity || ''} onChange={event => {
                    const quantity = Number(event.target.value);
                    setCorrection({ ...correction, items: items.map(entry => entry !== item ? entry : { ...entry, quantity }) });
                  }} />
                </label>
              )}
              {correction && choices.length > 0 && (
                <label className="mt-2 block text-left">
                  Ganti menu
                  <select className="block min-h-[48px] w-full rounded-md border bg-card px-2" disabled={busy} value={item.menuId} onChange={event => {
                    const choice = choices.find(entry => entry.menuId === event.target.value);
                    if (!choice) return;
                    setCorrection({ ...correction, items: items.map(entry => entry !== item ? entry : {
                      ...entry, menuId: choice.menuId, name: choice.name, price: choice.price,
                      storeName: choice.store?.name ?? null, jastipFeePerItem: choice.jastipFeePerItem,
                    }) });
                  }}>
                    {!choices.some(choice => choice.menuId === item.menuId) && <option value={item.menuId} disabled>Tidak tersedia</option>}
                    {choices.map(choice => <option key={choice.menuId} value={choice.menuId} disabled={items.some(entry => entry !== item && entry.menuId === choice.menuId)}>{choice.name}</option>)}
                  </select>
                </label>
              )}
              {correction && items.length > 1 && (
                <button type="button" disabled={busy} className="block min-h-[48px] cursor-pointer text-danger-fg underline" onClick={() => setCorrection({ ...correction, items: items.filter(entry => entry !== item) })}>
                  Hapus {item.name}
                </button>
              )}
            </div>
          </div>
        ))}
        <div className="mt-2 border-t border-dashed pt-2">
          <div className="flex justify-between"><span>Subtotal menu</span><span><Money value={totals.subtotal} /></span></div>
          <div className="flex justify-between"><span>Total fee jastip</span><span><Money value={totals.jastipTotal} /></span></div>
          <div className="mt-1 flex justify-between font-semibold"><span>Grand total</span><span><Money value={totals.grandTotal} /></span></div>
        </div>
      </section>

      <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">Nama</label>
          <input id="name" readOnly={readOnly} value={name} onChange={(e) => setName(e.target.value)} className="min-h-[48px] w-full rounded-md border px-3" required />
        </div>
        <div>
          <label htmlFor="phone" className="mb-1 block text-sm font-medium">Nomor HP/WhatsApp</label>
          <input id="phone" readOnly={readOnly} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08123456789" className="min-h-[48px] w-full rounded-md border px-3" required />
        </div>
        <div>
          <label htmlFor="note" className="mb-1 block text-sm font-medium">Catatan order (opsional)</label>
          <textarea id="note" readOnly={readOnly} value={note} onChange={(e) => setNote(e.target.value)} rows={3} className="w-full rounded-md border px-3 py-2" />
        </div>
        {!account ? (
          <p className="text-xs text-muted-foreground">
            Checkout sebagai guest. Punya akun? <Link href="/account/login" className="text-accent-ink underline">Masuk</Link> atau <Link href="/account/register" className="text-accent-ink underline">buat akun</Link>.
          </p>
        ) : (
          <p className="break-words text-xs text-muted-foreground">Login sebagai {account.name} · order akan terhubung ke akun.</p>
        )}
        {formError ? <p className="text-sm text-danger-fg" role="alert">{formError}</p> : null}
        <button type="submit" data-testid={pending ? 'checkout-retry' : 'checkout-submit'} disabled={busy} className="min-h-[48px] w-full cursor-pointer rounded-md bg-primary px-4 font-medium text-primary-foreground hover:bg-primary-hover active:bg-primary-hover disabled:cursor-wait disabled:opacity-60">
          {busy ? 'Memproses…' : pending?.result ? 'Buka pesanan' : correction ? 'Kirim koreksi' : pending ? 'Coba Lagi' : 'Buat Order'}
        </button>
      </form>
    </>
  );
}
