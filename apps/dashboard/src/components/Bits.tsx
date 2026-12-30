'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { tokenStore, type StaffLoginResult } from '@jastip/api-client';

export const inputClass = 'min-h-[44px] w-full rounded-md border bg-card px-3 text-sm';
export const labelClass = 'mb-1 block text-sm font-medium';
export const btnPrimary =
  'min-h-[44px] rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-50';
export const btnSecondary = 'min-h-[44px] rounded-md border px-4 text-sm font-medium';
export const btnDanger = 'min-h-[44px] rounded-md bg-destructive px-4 text-sm font-medium text-destructive-foreground disabled:opacity-50';

export function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString('id-ID')}`;
}

export function apiAssetUrl(path: string): string {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  const base = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, '');
  return `${base}${path}`;
}

export type ActiveContext = {
  platformRole?: string;
  activeTenantId?: string | null;
  membershipRole?: string | null;
  tenantSlug?: string | null;
};

export function readContext(): ActiveContext | null {
  return tokenStore.getActiveContext<ActiveContext>();
}

export function dashboardForContext(ctx: ActiveContext | null): string {
  if (!ctx) return '/login';
  if (ctx.platformRole === 'SUPER_ADMIN') return '/super-admin/dashboard';
  if (ctx.membershipRole === 'ADMIN_JASTIPER') return '/admin/dashboard';
  if (ctx.membershipRole === 'RE_JASTIPER') return '/rejastiper/dashboard';
  return '/select-tenant';
}

export function RequireRole({ role, children }: { role: 'admin' | 'rejastiper' | 'super'; children: ReactNode }) {
  const router = useRouter();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    const token = tokenStore.getStaffAccess();
    if (!token) {
      router.replace('/login');
      return;
    }
    const ctx = readContext();
    const ok =
      (role === 'super' && ctx?.platformRole === 'SUPER_ADMIN') ||
      (role === 'admin' && ctx?.membershipRole === 'ADMIN_JASTIPER') ||
      (role === 'rejastiper' && ctx?.membershipRole === 'RE_JASTIPER');
    setAllowed(ok);
  }, [role, router]);

  if (allowed === null) return <p className="p-6 text-sm text-muted-foreground">Memeriksa akses…</p>;
  if (!allowed) {
    return (
      <div className="mx-auto max-w-md p-6">
        <h1 className="text-xl font-semibold">403 — Akses ditolak</h1>
        <p className="mt-2 text-sm text-muted-foreground">Role Anda tidak dapat membuka halaman ini.</p>
        <Link href={dashboardForContext(readContext())} className={`${btnPrimary} mt-4 inline-flex items-center`}>
          Ke Dashboard Saya
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

const NAV: Record<'admin' | 'rejastiper' | 'super', Array<{ href: string; label: string }>> = {
  admin: [
    { href: '/admin/dashboard', label: 'Dashboard' },
    { href: '/admin/orders', label: 'Order' },
    { href: '/admin/menus', label: 'Menu' },
    { href: '/admin/qris', label: 'QRIS' },
    { href: '/admin/rejastipers', label: 'Re-Jastiper' },
    { href: '/admin/settings', label: 'Pengaturan' },
  ],
  rejastiper: [
    { href: '/rejastiper/dashboard', label: 'Dashboard' },
    { href: '/rejastiper/pool', label: 'Pool' },
    { href: '/rejastiper/orders', label: 'Order Saya' },
  ],
  super: [
    { href: '/super-admin/dashboard', label: 'Dashboard' },
    { href: '/super-admin/tenants', label: 'Tenant' },
    { href: '/super-admin/domains', label: 'Domain' },
    { href: '/super-admin/stores', label: 'Toko' },
    { href: '/super-admin/catalog', label: 'Katalog' },
    { href: '/super-admin/users', label: 'User' },
    { href: '/super-admin/monitoring', label: 'Monitoring' },
  ],
};

export function Shell({
  role,
  title,
  children,
  actions,
}: {
  role: 'admin' | 'rejastiper' | 'super';
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const router = useRouter();
  const [tenantLabel, setTenantLabel] = useState('');

  useEffect(() => {
    const ctx = readContext();
    if (ctx?.tenantSlug) setTenantLabel(ctx.tenantSlug);
  }, []);

  function logout() {
    tokenStore.clearStaffTokens();
    router.replace('/login');
  }

  return (
    <div className="min-h-screen">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-3">
          <div>
            <p className="text-sm font-semibold">Jastip Backoffice</p>
            {tenantLabel ? <p className="text-xs text-muted-foreground">Tenant: {tenantLabel}</p> : null}
          </div>
          <div className="flex items-center gap-2">
            {role === 'rejastiper' ? (
              <Link href="/select-tenant" className="min-h-[44px] inline-flex items-center rounded-md border px-3 text-sm">
                Pindah Tenant
              </Link>
            ) : null}
            <button onClick={logout} className="min-h-[44px] rounded-md border px-3 text-sm">Keluar</button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 pb-2 text-sm">
          {NAV[role].map((item) => (
            <Link key={item.href} href={item.href} className="min-h-[40px] whitespace-nowrap rounded-md px-3 py-2 hover:bg-secondary">
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-xl font-semibold">{title}</h1>
          {actions}
        </div>
        {children}
      </main>
    </div>
  );
}

export function StatusBadge({ status, label }: { status: string; label?: string }) {
  const tone =
    status === 'COMPLETED'
      ? 'bg-success-bg text-success-foreground'
      : status === 'FAILED_EXPIRED'
        ? 'bg-destructive/10 text-destructive'
        : status === 'WAITING_PAYMENT'
          ? 'bg-warning-bg text-warning-foreground'
          : 'bg-secondary text-foreground';
  return <span className={`inline-block rounded-full px-2 py-1 text-xs font-medium ${tone}`}>{label || status}</span>;
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success' | 'warning'; children: ReactNode }) {
  const cls =
    tone === 'error'
      ? 'border-destructive/40 bg-destructive/10 text-destructive'
      : tone === 'success'
        ? 'border-success/40 bg-success-bg text-success-foreground'
        : tone === 'warning'
          ? 'border-warning/40 bg-warning-bg text-warning-foreground'
          : 'border-info/40 bg-info-bg text-info-foreground';
  return <div className={`rounded-md border p-3 text-sm ${cls}`}>{children}</div>;
}

export function LoadingText({ label = 'Memuat…' }: { label?: string }) {
  return <p className="py-4 text-sm text-muted-foreground">{label}</p>;
}

export function ErrorText({ message }: { message: string }) {
  return <Notice tone="error">{message}</Notice>;
}

export function saveLoginContext(result: StaffLoginResult): ActiveContext | null {
  if (result.accessToken && result.refreshToken) {
    tokenStore.setStaffTokens(result.accessToken, result.refreshToken);
    const ctx: ActiveContext = {
      platformRole: result.activeContext?.platformRole || (result.user.platformRole === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : undefined),
      activeTenantId: result.activeContext?.tenantId || result.activeContext?.activeTenantId || null,
      membershipRole:
        (result.activeContext?.role as ActiveContext['membershipRole'] | undefined) ||
        result.activeContext?.membershipRole ||
        null,
      tenantSlug: result.activeContext?.tenantSlug || null,
    };
    tokenStore.setActiveContext(ctx);
    return ctx;
  }
  return null;
}
