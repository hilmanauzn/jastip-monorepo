'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { ApiError, tokenStore, useCustomerLogout, useStorefrontContext } from '@jastip/api-client';
import { resolveTenantBrand, type ThemeName } from '@jastip/ui/tokens';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Moon,
  Package,
  Receipt,
  ShieldCheck,
  ShoppingCart,
  Sun,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

export function formatRupiah(value: number): string {
  return `Rp${Math.round(value).toLocaleString('id-ID')}`;
}

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label="Ganti mode terang atau gelap"
      title="Mode terang atau gelap"
      className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-md border border-input bg-card text-foreground hover:bg-secondary"
    >
      {theme === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </button>
  );
}

function brandStyle(primaryColor: string | null | undefined, theme: ThemeName): CSSProperties {
  const brand = resolveTenantBrand(primaryColor, theme);
  return {
    '--tenant-brand-solid': brand.solid,
    '--tenant-brand-hover': brand.hover,
    '--tenant-brand-soft': brand.soft,
    '--tenant-brand-ink': brand.ink,
    '--accent': brand.solid,
    '--accent-hover': brand.hover,
    '--accent-soft': brand.soft,
    '--accent-ink': brand.ink,
    '--accent-contrast': brand.onSolid,
    '--focus-ring': brand.ink,
  } as CSSProperties;
}

export function Shell({ children, title }: { children: ReactNode; title?: string }) {
  const context = useStorefrontContext();
  const { theme } = useTheme();
  const tenant = context.data;
  const style = brandStyle(tenant?.primaryColor ?? null, theme);
  const brandName = tenant?.name || title || 'Jastip';
  const initial = brandName.slice(0, 2).toUpperCase();

  return (
    <div style={style} className="min-h-screen bg-background text-foreground">
      <div className="mx-auto w-full max-w-[1040px] px-4 pb-32 pt-4">
        <header className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3">
          <Link href="/" className="flex min-h-[48px] min-w-0 items-center gap-2 text-accent-ink">
            {tenant?.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={tenant.logoUrl.startsWith('http') ? tenant.logoUrl : `${(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, '')}${tenant.logoUrl}`} alt={`Logo ${brandName}`} width={40} height={40} className="h-10 w-10 rounded-md object-cover" />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-primary text-xs font-bold text-primary-foreground" aria-hidden="true">
                {initial}
              </span>
            )}
            <span className="truncate text-lg font-extrabold">{brandName}</span>
          </Link>
          <nav className="flex shrink-0 items-center gap-1 text-sm" aria-label="Navigasi storefront">
            <Link href="/track" className="inline-flex min-h-[48px] items-center px-2 font-medium text-accent-ink underline-offset-4 hover:underline">
              Lacak
            </Link>
            <Link href="/account/orders" className="inline-flex min-h-[48px] items-center px-2 font-medium text-accent-ink underline-offset-4 hover:underline">
              Akun
            </Link>
            <ThemeToggle />
          </nav>
        </header>
        {children}
      </div>
    </div>
  );
}

export function hasInvalidSession(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || (error.status === 404 && Boolean(tokenStore.getCustomerAccess())));
}

export function CustomerSessionInvalid() {
  const logout = useCustomerLogout();
  return (
    <div data-testid="customer-session-invalid" className="rounded-lg border bg-card p-4 text-sm">
      <p role="alert">Sesi Anda sudah berakhir atau akun ini milik toko lain. Masuk lagi atau keluar di perangkat ini.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Link href="/account/login" className="inline-flex min-h-[48px] items-center rounded-md bg-primary px-4 font-medium text-primary-foreground hover:bg-primary-hover">Masuk</Link>
        {tokenStore.getCustomerRefresh() && (
          <button type="button" disabled={logout.isPending} onClick={() => logout.mutate()} className="min-h-[48px] cursor-pointer rounded-md border px-4 hover:bg-secondary active:bg-muted disabled:opacity-60">
            Keluar dan akhiri sesi lama
          </button>
        )}
        <button type="button" onClick={() => tokenStore.clearCustomerTokens()} className="min-h-[48px] cursor-pointer rounded-md border px-4 hover:bg-secondary active:bg-muted">
          Keluar di perangkat ini
        </button>
      </div>
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="rounded-lg border border-danger-border bg-danger-bg p-4 text-sm text-danger-fg" role="alert">
      <p>{message}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 min-h-[48px] rounded-md border border-danger-border bg-card px-4 font-semibold text-danger-fg"
        >
          Coba lagi
        </button>
      ) : null}
    </div>
  );
}

export function Loading() {
  return <p className="py-6 text-sm text-muted-foreground" aria-busy="true">Memuat…</p>;
}

export function Money({ value }: { value: number }) {
  return <span className="tabular-nums">{formatRupiah(value)}</span>;
}

const STATUS_TONE: Record<string, string> = {
  WAITING_PAYMENT: 'waiting',
  PAYMENT_VERIFIED: 'verified',
  READY_TO_PROCESS: 'ready',
  IN_PROCESS: 'processing',
  PURCHASE_PROOF_UPLOADED: 'proof',
  COMPLETED: 'completed',
  FAILED_EXPIRED: 'failed',
};

function StatusIcon({ status }: { status: string }) {
  switch (status) {
    case 'WAITING_PAYMENT':
      return <Clock size={14} aria-hidden="true" />;
    case 'PAYMENT_VERIFIED':
      return <ShieldCheck size={14} aria-hidden="true" />;
    case 'READY_TO_PROCESS':
      return <Package size={14} aria-hidden="true" />;
    case 'IN_PROCESS':
      return <ShoppingCart size={14} aria-hidden="true" />;
    case 'PURCHASE_PROOF_UPLOADED':
      return <Receipt size={14} aria-hidden="true" />;
    case 'COMPLETED':
      return <CheckCircle2 size={14} aria-hidden="true" />;
    case 'FAILED_EXPIRED':
      return <AlertTriangle size={14} aria-hidden="true" />;
    default:
      return <Clock size={14} aria-hidden="true" />;
  }
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const tone = STATUS_TONE[status] || 'processing';
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold"
      style={{
        backgroundColor: `var(--status-${tone}-bg)`,
        color: `var(--status-${tone}-fg)`,
        borderColor: `var(--status-${tone}-border)`,
      }}
    >
      <StatusIcon status={status} />
      <span>{label || status}</span>
    </span>
  );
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
