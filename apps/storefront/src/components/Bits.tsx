'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';

export function Shell({ children, title }: { children: ReactNode; title?: string }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-4">
      <header className="mb-4 flex items-center justify-between gap-3">
        <Link href="/" className="min-h-[48px] inline-flex items-center text-lg font-semibold text-primary">
          {title || 'Jastip'}
        </Link>
        <nav className="flex items-center gap-2 text-sm">
          <Link href="/track" className="inline-flex min-h-[48px] items-center px-2 text-muted-foreground underline">
            Lacak
          </Link>
          <Link href="/account/orders" className="inline-flex min-h-[48px] items-center px-2 text-muted-foreground underline">
            Akun
          </Link>
        </nav>
      </header>
      {children}
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive">
      <p>{message}</p>
      {onRetry ? (
        <button onClick={onRetry} className="mt-2 min-h-[48px] rounded-md border border-destructive px-3 font-medium">
          Coba lagi
        </button>
      ) : null}
    </div>
  );
}

export function Loading() {
  return <p className="py-6 text-sm text-muted-foreground">Memuat…</p>;
}

export function Money({ value }: { value: number }) {
  return <span className="tabular-nums">Rp {Math.round(value).toLocaleString('id-ID')}</span>;
}

export function useStoredCartCount(): number {
  const [count, setCount] = useState(0);
  useEffect(() => {
    const update = () => {
      try {
        const raw = localStorage.getItem('jastip_storefront_cart_v1');
        const items = raw ? (JSON.parse(raw) as Array<{ quantity: number }>) : [];
        setCount(items.reduce((sum, item) => sum + item.quantity, 0));
      } catch {
        setCount(0);
      }
    };
    update();
    window.addEventListener('jastip-cart-updated', update);
    return () => window.removeEventListener('jastip-cart-updated', update);
  }, []);
  return count;
}
