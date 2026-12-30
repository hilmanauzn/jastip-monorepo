'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { staffAuthApi } from '@jastip/api-client';
import { btnPrimary, ErrorText, inputClass, labelClass, saveLoginContext } from '@/components/Bits';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await staffAuthApi.login(email.trim(), password);
      if (result.requiresTenantSelection && result.selectionToken) {
        localStorage.setItem('selection_token', result.selectionToken);
        localStorage.setItem('pending_memberships', JSON.stringify(result.memberships || []));
        router.push('/select-tenant');
        return;
      }
      const ctx = saveLoginContext(result);
      if (!ctx) {
        setError('Respons login tidak lengkap');
        return;
      }
      if (ctx.platformRole === 'SUPER_ADMIN') router.push('/super-admin/dashboard');
      else if (ctx.membershipRole === 'ADMIN_JASTIPER') router.push('/admin/dashboard');
      else if (ctx.membershipRole === 'RE_JASTIPER') router.push('/rejastiper/dashboard');
      else router.push('/select-tenant');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login gagal');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-8">
      <h1 className="mb-1 text-2xl font-semibold">Masuk Backoffice Jastip</h1>
      <p className="mb-4 text-sm text-muted-foreground">Super Admin, Admin Jastiper, atau Re-Jastiper.</p>
      <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-4">
        <div>
          <label htmlFor="email" className={labelClass}>Email</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass} required />
        </div>
        <div>
          <label htmlFor="password" className={labelClass}>Password</label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} required />
        </div>
        {error ? <ErrorText message={error} /> : null}
        <button type="submit" disabled={loading} className={`${btnPrimary} w-full`}>
          {loading ? 'Memproses…' : 'Masuk'}
        </button>
      </form>
    </main>
  );
}
