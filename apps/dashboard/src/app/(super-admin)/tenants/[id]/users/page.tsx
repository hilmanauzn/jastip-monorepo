'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { Plus, Search, Filter, Edit, Trash2, Eye, Mail, Shield, UserCheck, UserX } from 'lucide-react';
import { DataTable, Column } from '@jastip/ui';
import { useUsers, useDeleteUser } from '@jastip/api-client';
import { Modal } from '@jastip/ui';
import { Button } from '@jastip/ui';
import { Input } from '@jastip/ui';
import { Badge } from '@jastip/ui';

export default function UserListPage() {
  const params = useParams();
  const tenantId = params.id as string;

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'ADMIN_TENANT' | 'STAFF'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<string | null>(null);

  const { data, isLoading, refetch } = useUsers(
    { page: 1, limit: 50, search, role: roleFilter === 'all' ? undefined : roleFilter }
  );

  const deleteUser = useDeleteUser();

  const handleDeleteClick = (id: string) => {
    setUserToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (userToDelete) {
      deleteUser.mutate(userToDelete, {
        onSuccess: () => {
          setDeleteDialogOpen(false);
          setUserToDelete(null);
          refetch();
        },
      });
    }
  };

  const columns: Column<any>[] = [
    {
      key: 'name',
      label: 'Nama',
      sortable: true,
      filterable: true,
      render: (row) => (
        <div>
          <p className="font-medium">{row.name}</p>
          <p className="text-xs text-muted-foreground">{row.email}</p>
        </div>
      ),
    },
    {
      key: 'role',
      label: 'Role',
      sortable: true,
      filterable: true,
      filterOptions: [
        { value: 'ADMIN_TENANT', label: 'Admin Toko' },
        { value: 'STAFF', label: 'Staff' },
      ],
      render: (row) => (
        <Badge variant={row.role === 'ADMIN_TENANT' ? 'default' : 'secondary'}>
          {row.role === 'ADMIN_TENANT' ? 'Admin Toko' : 'Staff'}
        </Badge>
      ),
    },
    {
      key: 'lastLoginAt',
      label: 'Login Terakhir',
      sortable: true,
      filterable: false,
      render: (row) => row.lastLoginAt ? new Date(row.lastLoginAt).toLocaleDateString('id-ID') : <span className="text-muted-foreground">Belum pernah</span>,
    },
    {
      key: 'createdAt',
      label: 'Dibuat',
      sortable: true,
      filterable: false,
      render: (row) => new Date(row.createdAt).toLocaleDateString('id-ID'),
    },
    {
      key: 'actions',
      label: 'Aksi',
      sortable: false,
      filterable: false,
      align: 'center',
      width: '140px',
      render: (row) => (
        <div className="flex items-center justify-center gap-2">
          <Link
            href={`/dashboard/tenants/${tenantId}/users/${row.id}`}
            className="p-1.5 rounded hover:bg-primary/10 text-primary transition-colors"
            title="Lihat Detail"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <Link
            href={`/dashboard/tenants/${tenantId}/users/${row.id}/edit`}
            className="p-1.5 rounded hover:bg-blue-100 text-blue-600 transition-colors"
            title="Edit"
          >
            <Edit className="h-4 w-4" />
          </Link>
          <button
            onClick={() => handleDeleteClick(row.id)}
            className="p-1.5 rounded hover:bg-red-100 text-red-600 transition-colors"
            title="Nonaktifkan"
            disabled={deleteUser.isPending}
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            href={`/dashboard/tenants/${tenantId}`}
            className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 mb-2"
          >
            <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Kembali ke detail toko
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">Kelola User</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola admin dan staff untuk toko ini</p>
        </div>
        <Link
          href={`/dashboard/tenants/${tenantId}/users/new`}
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Tambah User
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Cari nama atau email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            size="sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as 'all' | 'ADMIN_TENANT' | 'STAFF')}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
          >
            <option value="all">Semua Role</option>
            <option value="ADMIN_TENANT">Admin Toko</option>
            <option value="STAFF">Staff</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={data?.data || []}
        rowKey="id"
        loading={isLoading}
        emptyState={{
          illustration: 'generic',
          title: 'Belum ada user',
          description: 'Klik tombol "Tambah User" untuk menambahkan admin atau staff.',
          action: (
            <Link href={`/dashboard/tenants/${tenantId}/users/new`}>
              <Button>Tambah User</Button>
            </Link>
          ),
        }}
      />

      <Modal
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Nonaktifkan User"
        size="sm"
      >
        <p className="text-sm text-muted-foreground">
          Yakin ingin menonaktifkan user ini? User tidak akan bisa login lagi.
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