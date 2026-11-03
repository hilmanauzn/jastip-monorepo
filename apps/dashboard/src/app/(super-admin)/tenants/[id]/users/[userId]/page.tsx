'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUser, useUpdateUser, useDeleteUser } from '@jastip/api-client';
import { Button } from '@jastip/ui';
import { Input } from '@jastip/ui';
import { Card } from '@jastip/ui';
import { Badge } from '@jastip/ui';
import { Modal } from '@jastip/ui';
import { Select } from '@jastip/ui';
import { ArrowLeft, Edit, Trash2, Mail, Shield, Calendar } from 'lucide-react';

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tenantId = params.id as string;
  const userId = params.userId as string;

  const { data: user, isLoading, refetch } = useUser(userId, { refetchOnWindowFocus: false } as any);
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    name: '',
    role: 'STAFF' as 'ADMIN_TENANT' | 'STAFF',
    password: '',
  });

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

  const handleEditOpen = () => {
    setFormData({
      email: user.email,
      name: user.name,
      role: user.role,
      password: '',
    });
    setEditDialogOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const data: any = {
      email: formData.email.trim(),
      name: formData.name.trim(),
      role: formData.role,
    };
    if (formData.password) {
      if (formData.password.length < 6) {
        alert('Password minimal 6 karakter');
        return;
      }
      data.password = formData.password;
    }
    updateUser.mutate(
      { id: userId, data },
      {
        onSuccess: () => {
          setEditDialogOpen(false);
          refetch();
        },
      }
    );
  };

  const handleDeleteClick = () => {
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    deleteUser.mutate(userId, {
      onSuccess: () => {
        setDeleteDialogOpen(false);
        router.push(`/dashboard/tenants/${tenantId}/users`);
        router.refresh();
      },
    });
  };

  const roleLabels: Record<string, string> = {
    SUPER_ADMIN: 'Super Admin',
    ADMIN_TENANT: 'Admin Toko',
    STAFF: 'Staff',
  };

  const roleBadges: Record<string, 'default' | 'secondary' | 'success' | 'destructive'> = {
    SUPER_ADMIN: 'destructive',
    ADMIN_TENANT: 'default',
    STAFF: 'secondary',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href={`/dashboard/tenants/${tenantId}/users`}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
            <p className="text-sm text-gray-500">{user.email}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={roleBadges[user.role] || 'secondary'}>
            {roleLabels[user.role] || user.role}
          </Badge>
          <Button variant="outline" onClick={handleEditOpen} size="sm">
            <Edit className="h-4 w-4 mr-1" />
            Edit
          </Button>
          <Button variant="outline" onClick={handleDeleteClick} size="sm" className="text-red-600 border-red-200 hover:bg-red-50">
            <Trash2 className="h-4 w-4 mr-1" />
            Nonaktifkan
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-6 space-y-6">
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Informasi Akun</h3>
            <dl className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-2 py-2 border-b">
                <dt className="text-gray-500">Email</dt>
                <dd className="font-medium text-gray-900">{user.email}</dd>
              </div>
              <div className="grid grid-cols-2 gap-2 py-2 border-b">
                <dt className="text-gray-500">Nama</dt>
                <dd className="font-medium text-gray-900">{user.name}</dd>
              </div>
              <div className="grid grid-cols-2 gap-2 py-2 border-b">
                <dt className="text-gray-500">Role</dt>
                <dd className="font-medium">
                  <Badge variant={roleBadges[user.role] || 'secondary'}>
                    {roleLabels[user.role] || user.role}
                  </Badge>
                </dd>
              </div>
              <div className="grid grid-cols-2 gap-2 py-2 border-b">
                <dt className="text-gray-500">Tenant ID</dt>
                <dd className="font-mono text-gray-900">{user.tenantId}</dd>
              </div>
              <div className="grid grid-cols-2 gap-2 py-2 border-b">
                <dt className="text-gray-500">Login Terakhir</dt>
                <dd className="text-gray-900">{user.lastLoginAt ? new Date(user.lastLoginAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Belum pernah'}</dd>
              </div>
              <div className="grid grid-cols-2 gap-2 py-2">
                <dt className="text-gray-500">Dibuat</dt>
                <dd className="text-gray-900">{new Date(user.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd>
              </div>
              <div className="grid grid-cols-2 gap-2 py-2">
                <dt className="text-gray-500">Diupdate</dt>
                <dd className="text-gray-900">{new Date(user.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</dd>
              </div>
            </dl>
          </div>

          <div className="pt-4 border-t">
            <h3 className="font-semibold text-gray-900 mb-4">Hak Akses</h3>
            <div className="space-y-2 text-sm">
              <p className="text-gray-600">Berdasarkan role <strong>{roleLabels[user.role] || user.role}</strong>:</p>
              {user.role === 'ADMIN_TENANT' && (
                <ul className="list-disc list-inside space-y-1 text-gray-600">
                  <li>Kelola restoran (tambah, edit, nonaktifkan)</li>
                  <li>Kelola menu (tambah, edit, bulk import, nonaktifkan)</li>
                  <li>Kelola aturan jastip (lihat, edit override restoran)</li>
                  <li>Kelola order (lihat, update status, update pembayaran, batalkan)</li>
                  <li>Kelola customer (tambah, edit, nonaktifkan)</li>
                  <li>Lihat analytics (penjualan, top items, kategori)</li>
                  <li>Kelola settings toko</li>
                  <li>Kelola user (tambah, edit, nonaktifkan staff/admin)</li>
                </ul>
              )}
              {user.role === 'STAFF' && (
                <ul className="list-disc list-inside space-y-1 text-gray-600">
                  <li>Lihat dashboard overview</li>
                  <li>Buat order di POS</li>
                  <li>Lihat menu dan restoran</li>
                </ul>
              )}
              {user.role === 'SUPER_ADMIN' && (
                <ul className="list-disc list-inside space-y-1 text-gray-600">
                  <li>Akses penuh ke semua tenant</li>
                  <li>Kelola tenant (tambah, edit, nonaktifkan)</li>
                  <li>Kelola global rules jastip</li>
                  <li>Lihat analytics cross-tenant</li>
                </ul>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">Aksi Cepat</h3>
          <div className="space-y-2">
            <Link
              href={`/dashboard/tenants/${tenantId}/users/${userId}/edit`}
              className="flex items-center gap-3 px-3 py-2 text-sm text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              <Edit className="h-5 w-5 text-gray-400" />
              Edit User
            </Link>
            <button
              onClick={handleDeleteClick}
              className="flex items-center gap-3 w-full px-3 py-2 text-sm text-red-600 rounded-lg hover:bg-red-50 transition-colors"
            >
              <Trash2 className="h-5 w-5" />
              Nonaktifkan User
            </button>
          </div>
        </Card>
      </div>

      <Modal
        open={editDialogOpen}
        onOpenChange={setEditDialogOpen}
        title="Edit User"
        size="md"
      >
        <form onSubmit={handleEditSubmit} className="space-y-4">
          <div>
            <label htmlFor="edit-email" className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <Input
              id="edit-email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
              className="w-full"
            />
          </div>
          <div>
            <label htmlFor="edit-name" className="block text-sm font-medium text-gray-700 mb-1">
              Nama
            </label>
            <Input
              id="edit-name"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full"
            />
          </div>
          <div>
            <label htmlFor="edit-role" className="block text-sm font-medium text-gray-700 mb-1">
              Role
            </label>
            <Select
              id="edit-role"
              value={formData.role}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, role: value as 'ADMIN_TENANT' | 'STAFF' }))}
              options={[
                { value: 'STAFF', label: 'Staff' },
                { value: 'ADMIN_TENANT', label: 'Admin Toko' },
              ]}
              className="w-full"
            />
          </div>
          <div>
            <label htmlFor="edit-password" className="block text-sm font-medium text-gray-700 mb-1">
              Password Baru (kosongkan jika tidak ingin mengubah)
            </label>
            <Input
              id="edit-password"
              type="password"
              value={formData.password}
              onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
              placeholder="Minimal 6 karakter"
              className="w-full"
            />
          </div>
          <div className="flex justify-end gap-3 pt-4 border-t">
            <Button type="button" variant="ghost" onClick={() => setEditDialogOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={updateUser.isPending}>
              Simpan Perubahan
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Nonaktifkan User"
        size="sm"
      >
        <p className="text-sm text-muted-foreground">
          Yakin ingin menonaktifkan user <strong>{user.name}</strong>? User tidak akan bisa login lagi.
        </p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="ghost" onClick={() => setDeleteDialogOpen(false)}>
            Batal
          </Button>
          <Button variant="destructive" onClick={confirmDelete} loading={deleteUser.isPending}>
            Nonaktifkan
          </Button>
        </div>
      </Modal>
    </div>
  );
}