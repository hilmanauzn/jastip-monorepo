'use client';

import { useEffect, useState } from 'react';
import { useStaffLogin } from '@jastip/api-client';
import { btnPrimary, ErrorText, inputClass, labelClass, ThemeToggle } from '@/components/Bits';

export default function LoginPage() {
  const login = useStaffLogin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await login.mutateAsync({ email: email.trim(), password });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal');
    }
  }

  return (
    <main className="relative mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-md bg-primary text-sm font-bold text-primary-foreground" aria-hidden="true">
        JT
      </span>
      <h1 className="mb-1 text-2xl font-bold">Masuk Backoffice Jastip</h1>
      <p className="mb-4 text-sm text-muted-foreground">Super Admin, Admin Jastiper, atau Re-Jastiper.</p>
      <form onSubmit={submit}>
        <fieldset disabled={!mounted || login.isPending} className="min-w-0 space-y-3 rounded-lg border bg-card p-4">
          <div>
            <label htmlFor="email" className={labelClass}>Email</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} required />
          </div>
          <div>
            <label htmlFor="password" className={labelClass}>Password</label>
            <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} required />
          </div>
          {error ? <ErrorText message={error} /> : null}
          <button type="submit" className={`${btnPrimary} w-full`}>
            {login.isPending ? 'Memproses…' : 'Masuk'}
          </button>
        </fieldset>
      </form>
    </main>
  );
}
