'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useCustomerRegister } from '@jastip/api-client';
import { Shell } from '@/components/Bits';

export default function CustomerRegisterPage() {
  const router = useRouter();
  const register = useCustomerRegister();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (new TextEncoder().encode(password).length > 72) {
      setError('Password maksimal 72 byte UTF-8');
      return;
    }
    if (password.length < 6) {
      setError('Password minimal 6 karakter');
      return;
    }
    try {
      await register.mutateAsync({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim() || undefined,
        password,
      });
      router.push('/account/orders');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Pendaftaran gagal');
    }
  }

  return (
    <Shell title="Buat Akun">
      <h1 className="mb-3 text-xl font-semibold">Buat Akun Customer</h1>
      <form onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-4">
        <div>
          <label htmlFor="name" className="mb-1 block text-sm font-medium">Nama</label>
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} className="min-h-[48px] w-full rounded-md border px-3" required />
        </div>
        <div>
          <label htmlFor="phone" className="mb-1 block text-sm font-medium">Nomor HP/WhatsApp</label>
          <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="08123456789" className="min-h-[48px] w-full rounded-md border px-3" required />
        </div>
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium">Email (opsional)</label>
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="min-h-[48px] w-full rounded-md border px-3" />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium">Password (maks. 72 byte UTF-8)</label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="min-h-[48px] w-full rounded-md border px-3" required />
        </div>
        {error ? <p className="text-sm text-danger-fg" role="alert">{error}</p> : null}
        <button type="submit" disabled={register.isPending} className="min-h-[48px] w-full rounded-md bg-primary px-4 font-medium text-primary-foreground disabled:opacity-60">
          {register.isPending ? 'Memproses…' : 'Daftar'}
        </button>
        <p className="text-sm text-muted-foreground">
          Sudah punya akun? <Link href="/account/login" className="text-accent-ink underline">Masuk</Link>
        </p>
      </form>
    </Shell>
  );
}
