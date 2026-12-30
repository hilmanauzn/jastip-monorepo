'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { tokenStore, watchSession } from '@jastip/api-client';
import LoginPage from '@/app/login/page';
import { dashboardForContext, readContext } from '@/components/Bits';

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 60 * 1000, refetchOnWindowFocus: false, retry: 1 },
      mutations: { networkMode: 'always' },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [client, setClient] = useState(createClient);
  const [revision, setRevision] = useState(0);
  const [target, setTarget] = useState<string | null>(null);
  const [warning, setWarning] = useState(false);

  useEffect(() => {
    const updateWarning = () => setWarning(localStorage.getItem('staff_logout_warning') === '1');
    const stop = watchSession('staff', () => {
      setClient(previous => {
        previous.clear();
        return createClient();
      });
      setRevision(previous => previous + 1);
      updateWarning();
      const next = tokenStore.getStaffAccess()
        ? dashboardForContext(readContext())
        : localStorage.getItem('selection_token') ? '/select-tenant' : '/login';
      setTarget(next);
      if (navigator.onLine || next !== '/login') router.replace(next);
      else window.history.replaceState(window.history.state, '', '/login');
    });
    updateWarning();
    window.addEventListener('storage', updateWarning);
    window.addEventListener('jastip-logout-confirmed', updateWarning);
    return () => {
      stop();
      window.removeEventListener('storage', updateWarning);
      window.removeEventListener('jastip-logout-confirmed', updateWarning);
    };
  }, [router]);

  useEffect(() => {
    if (target === '/login' && !navigator.onLine) {
      const reconnect = () => router.replace('/login');
      window.addEventListener('online', reconnect);
      return () => window.removeEventListener('online', reconnect);
    }
    if (pathname === target) setTarget(null);
  }, [pathname, router, target]);

  return (
    <QueryClientProvider key={revision} client={client}>
      {warning ? (
        <div data-testid="session-warning" role="alert" className="mx-auto max-w-md p-4 text-sm text-foreground">
          Anda sudah keluar di perangkat ini. Server belum mengonfirmasi bahwa sesi di perangkat lain sudah berakhir.
        </div>
      ) : null}
      {target === '/login' ? <LoginPage /> : target && target !== pathname ? <p className="p-6 text-sm">Mengarahkan…</p> : children}
    </QueryClientProvider>
  );
}