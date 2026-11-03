'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCreateTenant } from '@jastip/api-client';
import { Button } from '@jastip/ui';
import { Input } from '@jastip/ui';
import { Card } from '@jastip/ui';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function TenantFormPage() {
  const router = useRouter();
  const createTenant = useCreateTenant();
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    domain: '',
    logoUrl: '',
    isActive: true,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.name.trim()) newErrors.name = 'Nama toko wajib diisi';
    if (!formData.slug.trim()) newErrors.slug = 'Slug wajib diisi';
    else if (!/^[a-z0-9-]+$/.test(formData.slug)) newErrors.slug = 'Slug hanya boleh huruf kecil, angka, dan strip';
    if (formData.domain && !/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(formData.domain)) {
      newErrors.domain = 'Format domain tidak valid';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    createTenant.mutate(
      {
        name: formData.name.trim(),
        slug: formData.slug.trim().toLowerCase(),
        domain: formData.domain.trim() || undefined,
        logoUrl: formData.logoUrl.trim() || undefined,
        isActive: formData.isActive,
      },
      {
        onSuccess: () => {
          router.push('/dashboard/tenants');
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
        href="/dashboard/tenants"
        className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Kembali ke daftar toko
      </Link>

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tambah Toko Baru</h1>
        <p className="text-sm text-gray-500 mt-1">Isi informasi toko di bawah ini</p>
      </div>

      <Card className="p-6 space-y-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                Nama Toko <span className="text-red-500">*</span>
              </label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Contoh: Toko Baju Murah"
                error={errors.name}
                disabled={createTenant.isPending}
              />
            </div>

            <div>
              <label htmlFor="slug" className="block text-sm font-medium text-gray-700 mb-1">
                Slug <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">
                  toko.
                </span>
                <Input
                  id="slug"
                  value={formData.slug}
                  onChange={(e) => handleChange('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
                  placeholder="toko-a"
                  className="pl-10"
                  error={errors.slug}
                  disabled={createTenant.isPending}
                />
              </div>
              <p className="text-xs text-gray-500 mt-1">Digunakan untuk subdomain: slug.jastip.com</p>
            </div>

            <div>
              <label htmlFor="domain" className="block text-sm font-medium text-gray-700 mb-1">
                Custom Domain (Opsional)
              </label>
              <Input
                id="domain"
                value={formData.domain}
                onChange={(e) => handleChange('domain', e.target.value)}
                placeholder="toko-a.com"
                error={errors.domain}
                disabled={createTenant.isPending}
              />
            </div>

            <div>
              <label htmlFor="logoUrl" className="block text-sm font-medium text-gray-700 mb-1">
                Logo URL (Opsional)
              </label>
              <Input
                id="logoUrl"
                value={formData.logoUrl}
                onChange={(e) => handleChange('logoUrl', e.target.value)}
                placeholder="https://example.com/logo.png"
                disabled={createTenant.isPending}
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => handleChange('isActive', e.target.checked)}
              className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
              disabled={createTenant.isPending}
            />
            <label htmlFor="isActive" className="text-sm font-medium text-gray-700 cursor-pointer">
              Aktifkan toko ini
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <Link
              href="/dashboard/tenants"
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Batal
            </Link>
            <Button type="submit" loading={createTenant.isPending}>
              Simpan Toko
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}