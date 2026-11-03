'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser, useUpdateUser } from '@jastip/api-client';
import { Button } from '@jastip/ui';
import { Input } from '@jastip/ui';
import { Card } from '@jastip/ui';
import { Select } from '@jastip/ui';
import Link from 'next/link';

export default function UserEditPage() {
  const params = useParams();
  const router = useRouter();
  const tenantId = params.id as string;
  const userId = params.userId as string;

  const { data: user, isLoading } = useUser(userId, { refetchOnWindowFocus: false } as any);
  const updateUser = useUpdateUser();

  const [formData, setFormData] = useState({
    email: '',
    name: '',
    role: 'STAFF' as 'ADMIN_TENANT' | 'STAFF',
    password: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">User tidak ditemukan</p>
        <Link href={`/dashboard/tenants/${tenantId}/users`} className="mt-4 inline-block text-primary hover:underline">
          Kembali ke daftar user
        </Link>
      </div>
    );
  }

  // Initialize form data from user
  if (!formData.email && user) {
    setFormData({
      email: user.email,
      name: user.name,
      role: user.role,
      password: '',
    });
  }

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.email.trim()) newErrors.email = 'Email wajib diisi';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) newErrors.email = 'Format email tidak valid';
    if (!formData.name.trim()) newErrors.name = 'Nama wajib diisi';
    if (formData.password && formData.password.length < 6) newErrors.password = 'Password minimal 6 karakter';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    const data: any = {
      email: formData.email.trim(),
      name: formData.name.trim(),
      role: formData.role,
    };
    if (formData.password) {
      data.password = formData.password;
    }

    updateUser.mutate(
      { id: userId, data },
      {
        onSuccess: () => {
          router.push(`/dashboard/tenants/${tenantId}/users/${userId}`);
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
        href={`/dashboard/tenants/${tenantId}/users/${userId}`}
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
      >
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Kembali ke detail user
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Edit User</h1>
        <p className="text-sm text-gray-500 mt-1">Perbarui informasi user</p>
      </div>

      <Card className="p-6 space-y-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <Input
                id="email"
                type="email"
                value={formData.email}
                onChange={(e) => handleChange('email', e.target.value)}
                error={errors.email}
                disabled={updateUser.isPending}
              />
            </div>

            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Nama Lengkap
              </label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                error={errors.name}
                disabled={updateUser.isPending}
              />
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium text-gray-700 mb-1">
                Role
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
                disabled={updateUser.isPending}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                Password Baru (Opsional)
              </label>
              <Input
                id="password"
                type="password"
                value={formData.password}
                onChange={(e) => handleChange('password', e.target.value)}
                placeholder="Kosongkan jika tidak ingin mengubah"
                error={errors.password}
                disabled={updateUser.isPending}
              />
              <p className="text-xs text-gray-500 mt-1">Minimal 6 karakter</p>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Link
              href={`/dashboard/tenants/${tenantId}/users/${userId}`}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Batal
            </Link>
            <Button type="submit" loading={updateUser.isPending}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}