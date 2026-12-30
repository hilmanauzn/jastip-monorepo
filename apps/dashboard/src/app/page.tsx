'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { tokenStore } from '@jastip/api-client';
import { dashboardForContext, readContext } from '@/components/Bits';

export default function HomePage() {
  const router = useRouter();
  useEffect(() => {
    if (!tokenStore.getStaffAccess()) {
      router.replace('/login');
      return;
    }
    router.replace(dashboardForContext(readContext()));
  }, [router]);
  return <p className="p-6 text-sm text-muted-foreground">Mengarahkan…</p>;
}
