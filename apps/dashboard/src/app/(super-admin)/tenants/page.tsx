'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Filter, MoreVertical, Edit, Trash2, Eye, Users, Building2, DollarSign, Calendar } from 'lucide-react';
import { DataTable, Column } from '@jastip/ui';
import { useTenants, useDeleteTenant } from '@jastip/api-client';
import { Modal } from '@jastip/ui';
import { Button } from '@jastip/ui';
import { Input } from '@jastip/ui';
import { Badge } from '@jastip/ui';
import { formatCurrency } from '@jastip/ui';

export default function TenantListPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [tenantToDelete, setTenantToDelete] = useState<string | null>(null);

  const { data, isLoading, refetch } = useTenants(
    { page: 1, limit: 50, search, isActive: statusFilter === 'all' ? undefined : statusFilter === 'active' },
    { refetchOnWindowFocus: false } as any
  );

  const deleteTenant = useDeleteTenant();

  const handleDeleteClick = (id: string) => {
    setTenantToDelete(id);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (tenantToDelete) {
      deleteTenant.mutate(tenantToDelete, {
        onSuccess: () => {
          setDeleteDialogOpen(false);
          setTenantToDelete(null);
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
          <p className="text-xs text-muted-foreground">{row.slug}</p>
        </div>
      ),
    },
    {
      key: 'domain',
      label: 'Domain',
      sortable: false,
      filterable: false,
      render: (row) => row.domain || <span className="text-muted-foreground">—</span>,
    },
    {
      key: 'isActive',
      label: 'Status',
      sortable: true,
      filterable: true,
      filterOptions: [
        { value: 'true', label: 'Aktif' },
        { value: 'false', label: 'Nonaktif' },
      ],
      render: (row) => (
        <Badge variant={row.isActive ? 'success' : 'secondary'}>
          {row.isActive ? 'Aktif' : 'Nonaktif'}
        </Badge>
      ),
    },
    {
      key: 'totalRestaurants',
      label: 'Restoran',
      sortable: true,
      filterable: false,
      align: 'center',
      render: (row) => row._count?.restaurants || row.totalRestaurants || 0,
    },
    {
      key: 'totalUsers',
      label: 'User',
      sortable: true,
      filterable: false,
      align: 'center',
      render: (row) => row._count?.users || row.totalUsers || 0,
    },
    {
      key: 'ordersToday',
      label: 'Order Hari Ini',
      sortable: true,
      filterable: false,
      align: 'center',
      render: (row) => row.ordersToday || 0,
    },
    {
      key: 'revenueToday',
      label: 'Pendapatan Hari Ini',
      sortable: true,
      filterable: false,
      align: 'right',
      render: (row) => formatCurrency(row.revenueToday || 0),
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
      width: '180px',
      render: (row) => (
        <div className="flex items-center justify-center gap-2">
          <Link
            href={`/dashboard/tenants/${row.id}`}
            className="p-1.5 rounded hover:bg-primary/10 text-primary transition-colors"
            title="Lihat Detail"
          >
            <Eye className="h-4 w-4" />
          </Link>
          <Link
            href={`/dashboard/tenants/${row.id}/edit`}
            className="p-1.5 rounded hover:bg-blue-100 text-blue-600 transition-colors"
            title="Edit"
          >
            <Edit className="h-4 w-4" />
          </Link>
          <Link
            href={`/dashboard/tenants/${row.id}/users`}
            className="p-1.5 rounded hover:bg-green-100 text-green-600 transition-colors"
            title="Kelola User"
          >
            <Users className="h-4 w-4" />
          </Link>
          <button
            onClick={() => handleDeleteClick(row.id)}
            className="p-1.5 rounded hover:bg-red-100 text-red-600 transition-colors"
            title="Nonaktifkan"
            disabled={deleteTenant.isPending}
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
          <h1 className="text-2xl font-bold text-gray-900">Kelola Toko</h1>
          <p className="text-sm text-gray-500 mt-1">Kelola tenant, user, dan pengaturan toko</p>
        </div>
        <Link
          href="/dashboard/tenants/new"
          className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Tambah Toko
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            type="text"
            placeholder="Cari nama atau slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
            size="sm"
          />
        </div>
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-gray-400" />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-primary"
          >
            <option value="all">Semua Status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
        </div>
      </div>

      <DataTable
        columns={columns}
        data={data?.data || []}
        rowKey="id"
        loading={isLoading}
        emptyState={{
          illustration: 'tenant',
          title: 'Belum ada toko',
          description: 'Klik tombol "Tambah Toko" untuk membuat toko baru.',
        }}
      />

      <Modal
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        title="Nonaktifkan Toko"
        size="sm"
      >
        <p className="text-sm text-muted-foreground">
          Yakin ingin menonaktifkan toko ini? Data toko akan disembunyikan tapi tidak dihapus permanen.
        </p>
        <div className="flex justify-end gap-3 mt-6">
          <Button variant="ghost" onClick={() => setDeleteDialogOpen(false)}>
            Batal
          </Button>
          <Button variant="destructive" onClick={confirmDelete} loading={deleteTenant.isPending}>
            Nonaktifkan
          </Button>
        </div>
      </Modal>
    </div>
  );
}