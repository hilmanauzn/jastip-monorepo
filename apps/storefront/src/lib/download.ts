import { checkSession } from '@jastip/api-client';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, '');

export function apiUrl(path: string): string {
  if (path.startsWith('http')) return path;
  return `${API_URL}${path}`;
}

export async function downloadBlob(path: string, headers: Record<string, string>, filename: string): Promise<void> {
  const session = checkSession('customer');
  const res = await fetch(apiUrl(path), { headers });
  if (!res.ok) throw new Error('Gagal mengunduh file');
  const blob = await res.blob();
  checkSession('customer', session);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
