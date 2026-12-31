'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCustomerLogin } from '@jastip/api-client';
import { Shell } from '@/components/Bits';

export default function CustomerLoginPage() {
  const router = useRouter();
  const login = useCustomerLogin();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await login.mutateAsync({ identifier: identifier.trim(), password });
      router.push('/account/orders');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal');
    }
  }

  return (
    <Shell title="Masuk Akun">
      <h1 className="mb-3 text-xl font-semibold">Masuk Akun Customer</h1>
      <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-4">
        <div>
          <label htmlFor="identifier" className="mb-1 block text-sm font-medium">Nomor HP atau Email</label>
          <input id="identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} className="min-h-[48px] w-full rounded-md border px-3" required />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">Password</label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-[48px] w-full rounded-md border px-3" required />
        </div>
        {error ? <p className="text-sm text-danger-fg" role="alert">{error}</p> : null}
        <button type="submit" disabled={login.isPending} className="min-h-[48px] w-full rounded-md bg-primary px-4 font-medium text-primary-foreground disabled:opacity-60">
          {login.isPending ? 'Memproses…' : 'Masuk'}
        </button>
        <p className="text-sm text-muted-foreground">
          Belum punya akun? <Link href="/account/register" className="text-accent-ink underline">Daftar</Link>
        </p>
      </form>
    </Shell>
  );
}
