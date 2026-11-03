'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useTenant, useUpdateTenant, useDeleteTenant } from '@jastip/api-client';
import { Button } from '@jastip/ui';
import { Input } from '@jastip/ui';
import { Card } from '@jastip/ui';
import { Badge } from '@jastip/ui';
import { Modal } from '@jastip/ui';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@jastip/ui';
import { ArrowLeft, Edit, Trash2, Building2, Users, Utensils, CreditCard, Settings, DollarSign, Calendar, Package, Plus } from 'lucide-react';
import { formatCurrency } from '@jastip/ui';

export default function TenantDetailPage() {
  const params = useParams();
  const router = useRouter();
  const tenantId = params.id as string;

  const { data: tenant, isLoading, refetch } = useTenant(tenantId, { refetchOnWindowFocus: false } as any);
  const updateTenant = useUpdateTenant();
  const deleteTenant = useDeleteTenant();

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    slug: '',
    domain: '',
    logoUrl: '',
    isActive: true,
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  if (!tenant) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Toko tidak ditemukan</p>
        <Link href="/dashboard/tenants" className="mt-4 inline-block text-primary hover:underline">
          Kembali ke daftar toko
        </Link>
      </div>
    );
  }

  const handleEditOpen = () => {
    setFormData({
      name: tenant.name,
      slug: tenant.slug,
      domain: tenant.domain || '',
      logoUrl: tenant.logoUrl || '',
      isActive: tenant.isActive,
    });
    setEditDialogOpen(true);
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateTenant.mutate(
      { id: tenantId, data: formData },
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
    deleteTenant.mutate(tenantId, {
      onSuccess: () => {
        setDeleteDialogOpen(false);
        router.push('/dashboard/tenants');
        router.refresh();
      },
    });
  };

  const tabs = [
    { id: 'overview', label: 'Overview', icon: Building2 },
    { id: 'users', label: 'User', icon: Users },
    { id: 'restaurants', label: 'Restoran', icon: Utensils },
    { id: 'rules', label: 'Aturan Jastip', icon: CreditCard },
    { id: 'settings', label: 'Pengaturan', icon: Settings },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-4">
          <Link
            href="/dashboard/tenants"
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ArrowLeft className="h-5 w-5 text-gray-600" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{tenant.name}</h1>
            <p className="text-sm text-gray-500">Slug: {tenant.slug} {tenant.domain && `• Domain: ${tenant.domain}`}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant={tenant.isActive ? 'success' : 'secondary'}>
            {tenant.isActive ? 'Aktif' : 'Nonaktif'}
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

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          {tabs.map((tab) => (
            <TabsTrigger key={tab.id} value={tab.id} className="gap-2">
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-100 rounded-xl">
                  <Building2 className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total Restoran</p>
                  <p className="text-2xl font-bold">{tenant._count?.restaurants || tenant.totalRestaurants || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-green-100 rounded-xl">
                  <Users className="h-6 w-6 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Total User</p>
                  <p className="text-2xl font-bold">{tenant._count?.users || tenant.totalUsers || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-orange-100 rounded-xl">
                  <Package className="h-6 w-6 text-orange-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Order Hari Ini</p>
                  <p className="text-2xl font-bold">{tenant.ordersToday || 0}</p>
                </div>
              </div>
            </Card>
            <Card className="p-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-purple-100 rounded-xl">
                  <DollarSign className="h-6 w-6 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Pendapatan Hari Ini</p>
                  <p className="text-2xl font-bold">{formatCurrency(tenant.revenueToday || 0)}</p>
                </div>
              </div>
            </Card>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Informasi Toko</h3>
              <dl className="space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <dt className="text-gray-500">ID</dt>
                  <dd className="font-mono text-gray-900">{tenant.id}</dd>
                  <dt className="text-gray-500">Slug</dt>
                  <dd className="font-mono text-gray-900">{tenant.slug}</dd>
                  <dt className="text-gray-500">Domain</dt>
                  <dd className="font-mono text-gray-900">{tenant.domain || '—'}</dd>
                  <dt className="text-gray-500">Status</dt>
                  <dd className="font-medium">
                    <Badge variant={tenant.isActive ? 'success' : 'secondary'}>
                      {tenant.isActive ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </dd>
                  <dt className="text-gray-500">Dibuat</dt>
                  <dd className="text-gray-900">{new Date(tenant.createdAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
                  <dt className="text-gray-500">Diupdate</dt>
                  <dd className="text-gray-900">{new Date(tenant.updatedAt).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</dd>
                </div>
              </dl>
            </Card>

            <Card className="p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Statistik 30 Hari</h3>
              <dl className="space-y-3 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <dt className="text-gray-500">Total Order</dt>
                  <dd className="font-medium text-gray-900">{tenant.totalOrders || 0}</dd>
                  <dt className="text-gray-500">Total Pendapatan</dt>
                  <dd className="font-medium text-gray-900">{formatCurrency(tenant.totalRevenue || 0)}</dd>
                  <dt className="text-gray-500">Total Jastip Fee</dt>
                  <dd className="font-medium text-gray-900">{formatCurrency(tenant.totalJastipFee || 0)}</dd>
                </div>
              </dl>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <div className="flex justify-end">
            <Link href={`/dashboard/tenants/${tenantId}/users/new`}>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Tambah User
              </Button>
            </Link>
          </div>
          <Card>
            <p className="p-6 text-center text-gray-500">Halaman kelola user akan diimplementasikan di step selanjutnya</p>
          </Card>
        </TabsContent>

        <TabsContent value="restaurants" className="space-y-4">
          <div className="flex justify-end">
            <Link href={`/dashboard/restaurants/new?tenantId=${tenantId}`}>
              <Button size="sm">
                <Plus className="h-4 w-4 mr-1" />
                Tambah Restoran
              </Button>
            </Link>
          </div>
          <Card>
            <p className="p-6 text-center text-gray-500">Halaman kelola restoran akan diimplementasikan di step selanjutnya</p>
          </Card>
        </TabsContent>

        <TabsContent value="rules" className="space-y-4">
          <Card>
            <p className="p-6 text-center text-gray-500">Halaman aturan jastip akan diimplementasikan di step selanjutnya</p>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <p className="p-6 text-center text-gray-500">Halaman pengaturan akan diimplementasikan di step selanjutnya</p>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}