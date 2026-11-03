'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCreateUser } from '@jastip/api-client';
import { Button } from '@jastip/ui';
import { Input } from '@jastip/ui';
import { Card } from '@jastip/ui';
import { Select } from '@jastip/ui';
import Link from 'next/link';

export default function UserFormPage() {
  const params = useParams();
  const router = useRouter();
  const tenantId = params.id as string;

  const createUser = useCreateUser();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    role: 'STAFF' as 'ADMIN_TENANT' | 'STAFF',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email.trim()) newErrors.email = 'Email wajib diisi';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Format email tidak valid';
    if (!formData.password) newErrors.password = 'Password wajib diisi';
    else if (formData.password.length < 6) newErrors.password = 'Password minimal 6 karakter';
    if (!formData.name.trim()) newErrors.name = 'Nama wajib diisi';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    createUser.mutate(
      {
        email: formData.email.trim(),
        password: formData.password,
        name: formData.name.trim(),
        role: formData.role,
        tenantId,
      },
      {
        onSuccess: () => {
          router.push(`/dashboard/tenants/${tenantId}/users`);
          router.refresh();
        },
      }
    );
  };

  const handleChange = (field: string, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link
        href={`/dashboard/tenants/${tenantId}/users`}
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Kembali ke daftar user
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tambah User Baru</h1>
        <p className="text-sm text-gray-500 mt-1">Buat akun admin atau staff untuk toko ini</p>
      </div>

      <Card className="p-6 space-y-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email <span className="text-red-500">*</span>
              </label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                placeholder="user@toko.com"
                error={errors.email}
                disabled={createUser.isPending}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Minimal 6 karakter"
                error={errors.password}
                disabled={createUser.isPending}
              />
            </div>

            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Nama Lengkap <span className="text-red-500">*</span>
              </label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Nama user"
                error={errors.name}
                disabled={createUser.isPending}
              />
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">
                Role <span className="text-red-500">*</span>
              </label>
              <Select
                id="role"
                value={formData.role}
                onValueChange={(value) => handleChange('role', value as 'ADMIN_TENANT' | 'STAFF')}
                options={[
                  { value: 'STAFF', label: 'Staff (Read-only dashboard, buat order di POS)' },
                  { value: 'ADMIN_TENANT', label: 'Admin Toko (Kelola restoran, menu, order, rules, settings)' },
                ]}
                size="sm"
                className="w-full"
                disabled={createUser.isPending}
              />
            </div>
          </div>

          <div className="p-4 bg-gray-50 rounded-lg">
            <h4 className="font-medium text-gray-900 mb-2">Ringkasan Hak Akses</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• <strong>Staff:</strong> Baca dashboard, buat order di POS</li>
              <li>• <strong>Admin Toko:</strong> Kelola restoran, menu, aturan jastip, order, customer, analytics, settings</li>
            </ul>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Link
              href={`/dashboard/tenants/${tenantId}/users`}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Batal
            </Link>
            <Button type="submit" loading={createUser.isPending}>
              Simpan User
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}