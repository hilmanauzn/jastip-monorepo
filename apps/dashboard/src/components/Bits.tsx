'use client';

import Link from 'next/link';
import { useEffect, useState, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { tokenStore, useStaffLogout, type StaffLoginResult } from '@jastip/api-client';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  Globe,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Moon,
  Package,
  QrCode,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Sun,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';

export const inputClass =
  'min-h-[48px] w-full rounded-md border border-input bg-card px-3 text-base text-foreground placeholder:text-[color:var(--text-placeholder)]';
export const labelClass = 'mb-1 block text-sm font-semibold text-foreground';
export const btnPrimary =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary-hover disabled:opacity-50';
export const btnSecondary =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md border border-input bg-card px-4 text-sm font-medium text-foreground hover:bg-secondary disabled:opacity-50';
export const btnDanger =
  'inline-flex min-h-[48px] items-center justify-center gap-2 rounded-md bg-danger-solid px-4 text-sm font-semibold text-white hover:bg-danger-hover disabled:opacity-50';

export function formatRupiah(value: number): string {
  return `Rp${Math.round(value).toLocaleString('id-ID')}`;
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

  if (allowed === null) {
    return <p className="p-6 text-sm text-muted-foreground" aria-busy="true">Memeriksa akses…</p>;
  }
  if (!allowed) {
    return (
      <div className="mx-auto max-w-md p-6">
        <h1 className="text-2xl font-bold">403 — Akses ditolak</h1>
        <p className="mt-2 text-sm text-muted-foreground">Peran Anda tidak dapat membuka halaman ini.</p>
        <Link href={dashboardForContext(readContext())} className={`${btnPrimary} mt-4`}>
          Ke Dasbor Saya
        </Link>
      </div>
    );
  }
  return <>{children}</>;
}

type RoleKey = 'admin' | 'rejastiper' | 'super';

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const iconSize = 18;

const NAV_GROUPS: Record<RoleKey, NavGroup[]> = {
  admin: [
    {
      label: 'Operasional',
      items: [
        { href: '/admin/dashboard', label: 'Dasbor', icon: <LayoutDashboard size={iconSize} aria-hidden="true" /> },
        { href: '/admin/orders', label: 'Order', icon: <ClipboardList size={iconSize} aria-hidden="true" /> },
      ],
    },
    {
      label: 'Katalog & Tim',
      items: [
        { href: '/admin/menus', label: 'Menu', icon: <Utensils size={iconSize} aria-hidden="true" /> },
        { href: '/admin/rejastipers', label: 'Re-Jastiper', icon: <Users size={iconSize} aria-hidden="true" /> },
      ],
    },
    {
      label: 'Pembayaran',
      items: [{ href: '/admin/qris', label: 'QRIS', icon: <QrCode size={iconSize} aria-hidden="true" /> }],
    },
    {
      label: 'Sistem',
      items: [
        { href: '/admin/reports', label: 'Laporan', icon: <BarChart3 size={iconSize} aria-hidden="true" /> },
        { href: '/admin/settings', label: 'Pengaturan', icon: <Settings size={iconSize} aria-hidden="true" /> },
      ],
    },
  ],
  rejastiper: [
    {
      label: 'Operasional',
      items: [
        { href: '/rejastiper/dashboard', label: 'Dasbor', icon: <LayoutDashboard size={iconSize} aria-hidden="true" /> },
        { href: '/rejastiper/pool', label: 'Pool', icon: <Package size={iconSize} aria-hidden="true" /> },
        { href: '/rejastiper/orders', label: 'Order Saya', icon: <ClipboardList size={iconSize} aria-hidden="true" /> },
      ],
    },
    {
      label: 'Akun',
      items: [{ href: '/select-tenant', label: 'Pindah Tenant', icon: <Store size={iconSize} aria-hidden="true" /> }],
    },
  ],
  super: [
    {
      label: 'Platform',
      items: [
        { href: '/super-admin/dashboard', label: 'Dasbor', icon: <LayoutDashboard size={iconSize} aria-hidden="true" /> },
        { href: '/super-admin/tenants', label: 'Tenant', icon: <Store size={iconSize} aria-hidden="true" /> },
        { href: '/super-admin/domains', label: 'Domain', icon: <Globe size={iconSize} aria-hidden="true" /> },
      ],
    },
    {
      label: 'Katalog',
      items: [
        { href: '/super-admin/stores', label: 'Toko', icon: <Store size={iconSize} aria-hidden="true" /> },
        { href: '/super-admin/catalog', label: 'Katalog', icon: <Database size={iconSize} aria-hidden="true" /> },
      ],
    },
    {
      label: 'Operasional',
      items: [
        { href: '/super-admin/users', label: 'Pengguna', icon: <Users size={iconSize} aria-hidden="true" /> },
        { href: '/super-admin/monitoring', label: 'Monitoring', icon: <Activity size={iconSize} aria-hidden="true" /> },
      ],
    },
  ],
};

const ROLE_LABEL: Record<RoleKey, string> = {
  admin: 'Admin Jastiper',
  rejastiper: 'Re-Jastiper',
  super: 'Super Admin',
};

const MOBILE_PRIMARY: Record<RoleKey, Array<{ href: string; label: string; icon: ReactNode; more?: boolean }>> = {
  admin: [
    { href: '/admin/dashboard', label: 'Dasbor', icon: <LayoutDashboard size={20} aria-hidden="true" /> },
    { href: '/admin/orders', label: 'Order', icon: <ClipboardList size={20} aria-hidden="true" /> },
    { href: '/admin/menus', label: 'Menu', icon: <Utensils size={20} aria-hidden="true" /> },
    { href: '#more', label: 'Lainnya', icon: <MenuIcon size={20} aria-hidden="true" />, more: true },
  ],
  rejastiper: [
    { href: '/rejastiper/dashboard', label: 'Dasbor', icon: <LayoutDashboard size={20} aria-hidden="true" /> },
    { href: '/rejastiper/pool', label: 'Pool', icon: <Package size={20} aria-hidden="true" /> },
    { href: '/rejastiper/orders', label: 'Order', icon: <ClipboardList size={20} aria-hidden="true" /> },
    { href: '/select-tenant', label: 'Tenant', icon: <Store size={20} aria-hidden="true" /> },
  ],
  super: [
    { href: '/super-admin/dashboard', label: 'Dasbor', icon: <LayoutDashboard size={20} aria-hidden="true" /> },
    { href: '/super-admin/tenants', label: 'Tenant', icon: <Store size={20} aria-hidden="true" /> },
    { href: '/super-admin/catalog', label: 'Katalog', icon: <Database size={20} aria-hidden="true" /> },
    { href: '#more', label: 'Lainnya', icon: <MenuIcon size={20} aria-hidden="true" />, more: true },
  ],
};

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Shell({
  role,
  title,
  children,
  actions,
}: {
  role: RoleKey;
  title: string;
  children: ReactNode;
  actions?: ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname() || '';
  const [tenantLabel, setTenantLabel] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    const ctx = readContext();
    if (ctx?.tenantSlug) setTenantLabel(ctx.tenantSlug);
  }, []);

  useEffect(() => {
    setSheetOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!sheetOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSheetOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetOpen]);

  const signOut = useStaffLogout();
  function logout() {
    signOut.mutate(undefined, {
      onSuccess: () => router.replace('/login'),
      onError: () => window.alert('Sesi belum dicabut. Coba lagi.'),
    });
  }

  const groups = NAV_GROUPS[role];
  const allItems = groups.flatMap((group) => group.items);
  const mobilePrimary = MOBILE_PRIMARY[role];
  const mobileMore = allItems.filter((item) => !mobilePrimary.some((primary) => primary.href === item.href));
  const brandInitial = (tenantLabel || ROLE_LABEL[role]).slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="flex min-h-screen">
        <aside className="sticky top-0 hidden h-screen w-[232px] shrink-0 flex-col border-r border-sidebar-border bg-sidebar-bg text-sidebar-text lg:flex">
          <div className="flex items-center gap-3 border-b border-sidebar-border px-4 py-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-sidebar-active text-sm font-bold text-sidebar-text" aria-hidden="true">
              {brandInitial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{tenantLabel || 'Jastip'}</p>
              <p className="truncate text-xs text-sidebar-muted">{ROLE_LABEL[role]}</p>
            </div>
          </div>
          <nav className="flex-1 overflow-y-auto px-2 py-3" aria-label="Navigasi utama">
            {groups.map((group) => (
              <div key={group.label} className="mb-4">
                <p className="px-3 pb-1 text-xs font-medium text-sidebar-muted">{group.label}</p>
                <ul className="space-y-1">
                  {group.items.map((item) => {
                    const active = isActive(pathname, item.href);
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          aria-current={active ? 'page' : undefined}
                          className={`sidebar-link flex min-h-[48px] items-center gap-3 rounded-md px-3 text-sm ${
                            active
                              ? 'bg-sidebar-active font-semibold text-sidebar-text shadow-[inset_3px_0_0_0_var(--sidebar-focus)]'
                              : 'text-sidebar-text hover:bg-sidebar-hover'
                          }`}
                        >
                          <span aria-hidden="true">{item.icon}</span>
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="border-t border-sidebar-border px-4 py-3 text-xs text-sidebar-muted">
            {tenantLabel ? `${tenantLabel} · ` : ''}{ROLE_LABEL[role]}
          </div>
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex min-h-[56px] items-center justify-between gap-2 border-b border-border bg-card px-4 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent text-xs font-bold text-accent-contrast lg:hidden" aria-hidden="true">
                {brandInitial}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{tenantLabel || ROLE_LABEL[role]}</p>
                <p className="truncate text-xs text-muted-foreground">{ROLE_LABEL[role]}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {actions}
              <ThemeToggle />
              <button
                type="button"
                onClick={logout}
                disabled={signOut.isPending}
                aria-label="Keluar"
                title="Keluar"
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center gap-2 rounded-md border border-input bg-card px-3 text-sm font-medium text-foreground hover:bg-secondary"
              >
                <LogOut size={18} aria-hidden="true" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1280px] flex-1 px-4 pb-24 pt-5 lg:pb-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            </div>
            {children}
          </main>
        </div>
      </div>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 grid h-14 border-t border-nav-border bg-nav-bg lg:hidden"
        style={{ gridTemplateColumns: `repeat(${mobilePrimary.length}, minmax(0, 1fr))`, paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-label="Navigasi bawah"
      >
        {mobilePrimary.map((item) =>
          item.more ? (
            <button
              key={item.label}
              type="button"
              onClick={() => setSheetOpen(true)}
              className="flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs font-medium text-foreground"
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ) : (
            <Link
              key={item.href}
              href={item.href as string}
              aria-current={isActive(pathname, item.href as string) ? 'page' : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center gap-1 text-xs ${
                isActive(pathname, item.href as string) ? 'font-semibold text-accent-ink' : 'text-foreground'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          )
        )}
      </nav>

      {sheetOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu lainnya">
          <button
            type="button"
            aria-label="Tutup menu"
            className="absolute inset-0 h-full w-full bg-black/50"
            onClick={() => setSheetOpen(false)}
          />
          <div className="absolute inset-x-0 bottom-0 max-h-[80vh] overflow-y-auto rounded-t-xl border border-border bg-card p-4 shadow-[var(--shadow-3)]" style={{ paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg font-bold">Menu Lainnya</h2>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                aria-label="Tutup menu"
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-md border border-input"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1">
              {(mobileMore.length > 0 ? mobileMore : allItems).map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setSheetOpen(false)}
                  aria-current={isActive(pathname, item.href) ? 'page' : undefined}
                  className={`flex min-h-[48px] items-center gap-3 rounded-md px-3 text-sm ${
                    isActive(pathname, item.href) ? 'bg-secondary font-semibold text-accent-ink' : 'text-foreground hover:bg-secondary'
                  }`}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  <span>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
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

function statusIcon(status: string): ReactNode {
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
      {statusIcon(status)}
      <span>{label || status}</span>
    </span>
  );
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'error' | 'success' | 'warning'; children: ReactNode }) {
  const cls =
    tone === 'error'
      ? 'border-danger-border bg-danger-bg text-danger-fg'
      : tone === 'success'
        ? 'border-success-border bg-success-bg text-success-foreground'
        : tone === 'warning'
          ? 'border-warning-border bg-warning-bg text-warning-foreground'
          : 'border-info-border bg-info-bg text-info-foreground';
  return <div className={`rounded-md border p-3 text-sm ${cls}`}>{children}</div>;
}

export function LoadingText({ label = 'Memuat…' }: { label?: string }) {
  return <p className="py-4 text-sm text-muted-foreground" aria-busy="true">{label}</p>;
}

export function ErrorText({ message }: { message: string }) {
  return <Notice tone="error">{message}</Notice>;
}

export function saveLoginContext(result: StaffLoginResult): ActiveContext | null {
  if (result.accessToken && result.refreshToken) {
    tokenStore.setStaffTokens(result.accessToken, result.refreshToken);
    const ctx: ActiveContext = {
      platformRole:
        result.activeContext?.platformRole ||
        (result.user.platformRole === 'SUPER_ADMIN' ? 'SUPER_ADMIN' : undefined),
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
