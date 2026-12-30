'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AlertTriangle } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { devTenantHost, watchSession } from '@jastip/api-client';
import { clearCart } from '@/lib/cart';

function createClient() {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, refetchOnWindowFocus: false, retry: 1 },
      mutations: { networkMode: 'always' },
    },
  });
}

export function Providers({ children }: { children: ReactNode }) {
  const [client, setClient] = useState(createClient);
  const [revision, setRevision] = useState(0);
  const [warning, setWarning] = useState(false);

  useEffect(() => {
    let host = devTenantHost();
    const updateWarning = () => setWarning(localStorage.getItem('customer_logout_warning') === '1');
    const onStorage = (event: StorageEvent) => {
      if (event.key === null || event.key === 'customer_logout_warning') updateWarning();
    };
    const stop = watchSession('customer', () => {
      updateWarning();
      if (host !== devTenantHost()) {
        host = devTenantHost();
        clearCart();
      }
      setClient(previous => {
        previous.clear();
        return createClient();
      });
      setRevision(previous => previous + 1);
    });
    updateWarning();
    window.addEventListener('storage', onStorage);
    window.addEventListener('pageshow', updateWarning);
    window.addEventListener('jastip-customer-logout-confirmed', updateWarning);
    return () => {
      stop();
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('pageshow', updateWarning);
      window.removeEventListener('jastip-customer-logout-confirmed', updateWarning);
    };
  }, []);

  return (
    <QueryClientProvider key={revision} client={client}>
      {warning ? (
        <div data-testid="customer-logout-warning" role="alert" className="mx-auto flex max-w-[1040px] items-start gap-2 border-b border-warning-border bg-warning-bg p-4 text-sm text-warning-foreground">
          <AlertTriangle aria-hidden="true" className="h-5 w-5 shrink-0" />
          <p>Anda sudah keluar di perangkat ini. Server belum mengonfirmasi bahwa sesi di perangkat lain sudah berakhir.</p>
        </div>
      ) : null}
      {children}
    </QueryClientProvider>
  );
}
