'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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

  useEffect(() => {
    let host = devTenantHost();
    return watchSession('customer', () => {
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
  }, []);

  return <QueryClientProvider key={revision} client={client}>{children}</QueryClientProvider>;
}
