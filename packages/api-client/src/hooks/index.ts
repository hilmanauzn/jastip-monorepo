import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminApi,
  checkSession,
  rejastiperApi,
  staffAuthApi,
  storefrontApi,
  superAdminApi,
  tokenStore,
} from '../client';
import type { StaffLoginResult } from '../client';

function useInvalidate(keys: string[][]) {
  const queryClient = useQueryClient();
  return () => {
    for (const key of keys) queryClient.invalidateQueries({ queryKey: key });
  };
}

function saveStaffSession(data: StaffLoginResult) {
  if (data.requiresTenantSelection && data.selectionToken) {
    tokenStore.setStaffSelection(data.selectionToken, data.memberships ?? []);
  } else if (data.accessToken && data.refreshToken) {
    tokenStore.setStaffTokens(data.accessToken, data.refreshToken, data.activeContext);
  } else {
    throw new Error('Respons login tidak lengkap');
  }
}

export function useStaffLogin() {
  return useMutation({
    networkMode: 'always',
    onMutate: () => checkSession('staff'),
    mutationFn: ({ email, password }: { email: string; password: string }) => staffAuthApi.login(email, password),
    onSuccess: (data, _, session) => {
      checkSession('staff', session);
      saveStaffSession(data);
    },
  });
}

export function useSelectTenant() {
  return useMutation({
    networkMode: 'always',
    onMutate: () => checkSession('staff'),
    mutationFn: ({ tenantId, token }: { tenantId: string; token: string }) =>
      staffAuthApi.selectTenant(tenantId, token),
    onSuccess: (data, _, session) => {
      checkSession('staff', session);
      saveStaffSession(data);
    },
  });
}

export function useStaffLogout() {
  return useMutation({ networkMode: 'always', mutationFn: () => staffAuthApi.logout() });
}

export function useStaffMe(enabled = true) {
  return useQuery({
    queryKey: ['staff', 'me'],
    queryFn: () => staffAuthApi.me(),
    enabled,
    retry: false,
  });
}

// ── Storefront ──────────────────────────────────────────────

export function useStorefrontContext() {
  return useQuery({ queryKey: ['storefront', 'context'], queryFn: () => storefrontApi.context(), retry: 1 });
}

export function useStorefrontCatalog(params: { q?: string; storeId?: string; category?: string } = {}) {
  return useQuery({
    queryKey: ['storefront', 'catalog', params],
    queryFn: () => storefrontApi.catalog(params),
  });
}

export function useStorefrontOrder(accessToken: string) {
  return useQuery({
    queryKey: ['storefront', 'order', accessToken],
    queryFn: () => storefrontApi.getOrder(accessToken),
    enabled: Boolean(accessToken),
  });
}

export function useCreateStorefrontOrder() {
  return useMutation({
    mutationFn: (payload: Parameters<typeof storefrontApi.createOrder>[0]) => storefrontApi.createOrder(payload),
  });
}

export function useUploadPaymentProof() {
  const invalidate = useInvalidate([['storefront', 'order']]);
  return useMutation({
    mutationFn: ({ accessToken, file, senderName, note }: { accessToken: string; file: File; senderName: string; note: string }) =>
      storefrontApi.uploadPayment(accessToken, file, senderName, note),
    onSuccess: invalidate,
  });
}

export function useTrackingVerify() {
  return useMutation({
    mutationFn: (payload: { resiNumber?: string; trackingToken?: string; phone: string }) =>
      storefrontApi.trackingVerify(payload),
  });
}

export function useTrackingOrder(token: string | null) {
  return useQuery({
    queryKey: ['storefront', 'tracking', token],
    queryFn: () => storefrontApi.trackingOrder(token as string),
    enabled: Boolean(token),
    retry: false,
  });
}

export function useCustomerLogin() {
  return useMutation({
    networkMode: 'always',
    onMutate: () => checkSession('customer'),
    mutationFn: (payload: { identifier: string; password: string }) => storefrontApi.customerLogin(payload),
    onSuccess: (data, _, session) => {
      checkSession('customer', session);
      tokenStore.setCustomerTokens(data.accessToken, data.refreshToken);
    },
  });
}

export function useCustomerRegister() {
  return useMutation({
    networkMode: 'always',
    onMutate: () => checkSession('customer'),
    mutationFn: (payload: { name: string; phone: string; email?: string; password: string }) =>
      storefrontApi.customerRegister(payload),
    onSuccess: (data, _, session) => {
      checkSession('customer', session);
      tokenStore.setCustomerTokens(data.accessToken, data.refreshToken);
    },
  });
}

export function useCustomerLogout() {
  return useMutation({
    networkMode: 'always',
    onMutate: () => checkSession('customer'),
    mutationFn: () => storefrontApi.customerLogout(),
    onSuccess: (data, _, session) => {
      checkSession('customer', session);
      if (!data?.loggedOut) throw new Error('Server belum mengonfirmasi keluar.');
      tokenStore.clearCustomerTokens();
    },
  });
}

export function useCustomerMe(enabled = true) {
  return useQuery({
    queryKey: ['storefront', 'customer', 'me'],
    queryFn: () => storefrontApi.customerMe(),
    enabled: enabled && Boolean(tokenStore.getCustomerAccess()),
    staleTime: 0,
    retry: false,
  });
}

export function useCustomerOrders() {
  return useQuery({
    queryKey: ['storefront', 'customer', 'orders'],
    queryFn: () => storefrontApi.meOrders(),
    enabled: Boolean(tokenStore.getCustomerAccess()),
    retry: false,
  });
}

// ── Admin Jastiper ─────────────────────────────────────────

export function useAdminSummary() {
  return useQuery({ queryKey: ['admin', 'summary'], queryFn: () => adminApi.dashboardSummary() });
}

export function useAdminTenant(enabled = true) {
  return useQuery({ queryKey: ['admin', 'tenant'], queryFn: adminApi.getTenant, enabled, staleTime: 0 });
}

export function useUpdateAdminTenant() {
  const invalidate = useInvalidate([['admin', 'tenant'], ['admin', 'summary']]);
  return useMutation({
    mutationFn: (data: Parameters<typeof adminApi.updateTenant>[0]) => adminApi.updateTenant(data),
    onSuccess: invalidate,
  });
}

export function useAdminMembers(role = 'RE_JASTIPER') {
  return useQuery({ queryKey: ['admin', 'members', role], queryFn: () => adminApi.listMembers(role) });
}

export function useAdminAssignableMembers(enabled: boolean) {
  return useQuery({
    queryKey: ['admin', 'members', 'assignable'],
    queryFn: adminApi.listAssignableMembers,
    enabled,
    staleTime: 0,
  });
}

export function useAddRejastiper() {
  const invalidate = useInvalidate([['admin', 'members']]);
  return useMutation({
    mutationFn: (data: Parameters<typeof adminApi.addRejastiper>[0]) => adminApi.addRejastiper(data),
    onSuccess: invalidate,
  });
}

export function useUpdateMember() {
  const invalidate = useInvalidate([['admin', 'members']]);
  return useMutation({
    mutationFn: ({ membershipId, status }: { membershipId: string; status: 'ACTIVE' | 'SUSPENDED' | 'REMOVED' }) =>
      adminApi.updateMember(membershipId, status),
    onSuccess: invalidate,
  });
}

export function useAdminQris() {
  return useQuery({ queryKey: ['admin', 'qris'], queryFn: () => adminApi.listQris() });
}

export function useUploadQris() {
  const invalidate = useInvalidate([['admin', 'qris'], ['admin', 'summary']]);
  return useMutation({
    mutationFn: ({ file, label, merchantName }: { file: File; label: string; merchantName: string }) =>
      adminApi.uploadQris(file, label, merchantName),
    onSuccess: invalidate,
  });
}

export function useActivateQris() {
  const invalidate = useInvalidate([['admin', 'qris']]);
  return useMutation({ mutationFn: (id: string) => adminApi.activateQris(id), onSuccess: invalidate });
}

export function useAdminTenantMenus() {
  return useQuery({ queryKey: ['admin', 'tenant-menus'], queryFn: () => adminApi.listTenantMenus() });
}

export function useAdminGlobalMenus(params: { search?: string; storeId?: string } = {}) {
  return useQuery({
    queryKey: ['admin', 'global-menus', params],
    queryFn: () => adminApi.listGlobalMenus(params),
  });
}

export function useAdminCustomMenus() {
  return useQuery({ queryKey: ['admin', 'custom-menus'], queryFn: () => adminApi.listCustomMenus() });
}

export function useAddTenantMenu() {
  const invalidate = useInvalidate([['admin', 'tenant-menus']]);
  return useMutation({ mutationFn: (menuId: string) => adminApi.addTenantMenu(menuId), onSuccess: invalidate });
}

export function useUpdateTenantMenu() {
  const invalidate = useInvalidate([['admin', 'tenant-menus']]);
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { isAvailable?: boolean; sortOrder?: number } }) =>
      adminApi.updateTenantMenu(id, data),
    onSuccess: invalidate,
  });
}

export function useDeleteTenantMenu() {
  const invalidate = useInvalidate([['admin', 'tenant-menus']]);
  return useMutation({ mutationFn: (id: string) => adminApi.deleteTenantMenu(id), onSuccess: invalidate });
}

export function useCreateCustomMenu() {
  const invalidate = useInvalidate([['admin', 'custom-menus'], ['admin', 'tenant-menus']]);
  return useMutation({
    mutationFn: (data: Parameters<typeof adminApi.createCustomMenu>[0]) => adminApi.createCustomMenu(data),
    onSuccess: invalidate,
  });
}

export function useUpdateCustomMenu() {
  const invalidate = useInvalidate([['admin', 'custom-menus']]);
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: Parameters<typeof adminApi.updateCustomMenu>[1] }) =>
      adminApi.updateCustomMenu(id, data),
    onSuccess: invalidate,
  });
}

export function useDeleteCustomMenu() {
  const invalidate = useInvalidate([['admin', 'custom-menus'], ['admin', 'tenant-menus']]);
  return useMutation({ mutationFn: (id: string) => adminApi.deleteCustomMenu(id), onSuccess: invalidate });
}

export function useAdminOrders(params: NonNullable<Parameters<typeof adminApi.listOrders>[0]> = {}) {
  return useQuery({
    queryKey: ['admin', 'orders', params],
    enabled: !params.from || !params.to || params.from <= params.to,
    queryFn: async () => (await adminApi.listOrders(params)).data,
  });
}

export function useAdminOrder(id: string) {
  return useQuery({ queryKey: ['admin', 'order', id], queryFn: () => adminApi.getOrder(id), enabled: Boolean(id) });
}

export function useAdminOrderAction() {
  const invalidate = useInvalidate([['admin', 'order'], ['admin', 'orders'], ['admin', 'summary']]);
  return useMutation({
    mutationFn: (action: { orderId: string } & ({ type: 'ready' } | { type: 'start' } | { type: 'complete' } | { type: 'assign'; assigneeUserId: string; expectedAssignmentId: string | null } | { type: 'fail'; reason: string } | { type: 'reject'; paymentId: string; reason: string })) => {
      const { orderId } = action;
      switch (action.type) {
        case 'ready':
          return adminApi.markReady(orderId);
        case 'start':
          return adminApi.startOrder(orderId);
        case 'complete':
          return adminApi.completeOrder(orderId);
        case 'assign':
          return adminApi.assignOrder(orderId, action.assigneeUserId, action.expectedAssignmentId);
        case 'fail':
          return adminApi.failOrder(orderId, action.reason);
        case 'reject':
          return adminApi.rejectPayment(orderId, action.paymentId, action.reason);
      }
    },
    onSuccess: invalidate,
  });
}

export function useAdminVerifyPayment() {
  const invalidate = useInvalidate([['admin', 'order'], ['admin', 'orders'], ['admin', 'summary']]);
  return useMutation({
    mutationFn: ({ orderId, paymentId }: { orderId: string; paymentId: string }) =>
      adminApi.verifyPayment(orderId, paymentId),
    onSuccess: invalidate,
  });
}

export function useAdminReports(params: { from?: string; to?: string } = {}) {
  return useQuery({
    queryKey: ['admin', 'reports', params],
    queryFn: () => adminApi.getReportSummary(params),
  });
}

export function useAdminUploadProof() {
  const invalidate = useInvalidate([['admin', 'order'], ['admin', 'orders'], ['admin', 'summary']]);
  return useMutation({
    mutationFn: ({ orderId, file, note }: { orderId: string; file: File; note: string }) =>
      adminApi.uploadProof(orderId, file, note),
    onSuccess: invalidate,
  });
}

// ── Re-Jastiper ────────────────────────────────────────────

export function useRejastiperSummary() {
  return useQuery({ queryKey: ['rejastiper', 'summary'], queryFn: () => rejastiperApi.summary() });
}

export function useRejastiperPool() {
  return useQuery({ queryKey: ['rejastiper', 'pool'], queryFn: () => rejastiperApi.pool(), retry: false });
}

export function useClaimPoolOrder() {
  const invalidate = useInvalidate([['rejastiper']]);
  return useMutation({ mutationFn: (orderId: string) => rejastiperApi.claim(orderId), onSuccess: invalidate });
}

export function useRejastiperOrders(status?: string) {
  return useQuery({ queryKey: ['rejastiper', 'orders', status], queryFn: () => rejastiperApi.listOrders(status) });
}

export function useRejastiperOrder(id: string) {
  return useQuery({ queryKey: ['rejastiper', 'order', id], queryFn: () => rejastiperApi.getOrder(id), enabled: Boolean(id) });
}

export function useRejastiperOrderAction() {
  const invalidate = useInvalidate([['rejastiper']]);
  return useMutation({
    mutationFn: ({ orderId, type, file, note }: { orderId: string; type: 'start' | 'proof'; file?: File; note?: string }) =>
      type === 'start'
        ? rejastiperApi.startOrder(orderId)
        : rejastiperApi.uploadProof(orderId, file as File, note || ''),
    onSuccess: invalidate,
  });
}

// ── Super Admin ────────────────────────────────────────────

export function useSuperSummary() {
  return useQuery({ queryKey: ['super', 'summary'], queryFn: () => superAdminApi.monitoringSummary() });
}

export function useSuperTenants(params: { search?: string; status?: string; page?: number; limit?: number } = {}) {
  return useQuery({
    queryKey: ['super', 'tenants', params],
    queryFn: async () => (await superAdminApi.listTenants(params)).data,
  });
}

export function useSuperTenant(id: string) {
  return useQuery({ queryKey: ['super', 'tenant', id], queryFn: () => superAdminApi.getTenant(id), enabled: Boolean(id) });
}

export function useSuperTenantAction() {
  const invalidate = useInvalidate([['super']]);
  return useMutation({
    mutationFn: (
      action:
        | { type: 'create'; data: { name: string; slug: string; description?: string } }
        | { type: 'activate'; id: string }
        | { type: 'suspend'; id: string }
        | { type: 'update'; id: string; data: { name?: string; description?: string | null; slug?: string } }
    ) => {
      if (action.type === 'create') return superAdminApi.createTenant(action.data);
      if (action.type === 'activate') return superAdminApi.activateTenant(action.id);
      if (action.type === 'suspend') return superAdminApi.suspendTenant(action.id);
      return superAdminApi.updateTenant(action.id, action.data);
    },
    onSuccess: invalidate,
  });
}

export function useSuperDomains() {
  return useQuery({ queryKey: ['super', 'domains'], queryFn: () => superAdminApi.listDomains() });
}

export function useSuperTenantMembers(tenantId: string) {
  return useQuery({
    queryKey: ['super', 'members', tenantId],
    queryFn: () => superAdminApi.listMembers(tenantId),
    enabled: Boolean(tenantId),
  });
}

export function useSuperMemberActions(tenantId: string) {
  const invalidate = useInvalidate([['super', 'members', tenantId], ['super', 'tenant', tenantId]]);
  return useMutation({
    mutationFn: (action: { type: 'add'; userId: string; role: 'ADMIN_JASTIPER' | 'RE_JASTIPER' } | { type: 'update'; membershipId: string; status: 'ACTIVE' | 'SUSPENDED' | 'REMOVED' }) =>
      action.type === 'add'
        ? superAdminApi.addMember(tenantId, action.userId, action.role)
        : superAdminApi.updateMember(tenantId, action.membershipId, action.status),
    onSuccess: invalidate,
  });
}

export function useSuperStores() {
  return useQuery({ queryKey: ['super', 'stores'], queryFn: () => superAdminApi.listStores() });
}

export function useSuperStoreAction() {
  const invalidate = useInvalidate([['super', 'stores']]);
  return useMutation({
    mutationFn: async (
      action:
        | { type: 'create'; data: Parameters<typeof superAdminApi.createStore>[0] }
        | { type: 'update'; id: string; data: Parameters<typeof superAdminApi.updateStore>[1] }
        | { type: 'deactivate'; id: string }
    ): Promise<unknown> => {
      if (action.type === 'create') return superAdminApi.createStore(action.data);
      if (action.type === 'deactivate') return superAdminApi.deactivateStore(action.id);
      return superAdminApi.updateStore(action.id, action.data);
    },
    onSuccess: invalidate,
  });
}

export function useSuperMenus(params: { search?: string; storeId?: string } = {}) {
  return useQuery({ queryKey: ['super', 'menus', params], queryFn: () => superAdminApi.listMenus(params) });
}

export function useSuperMenuAction() {
  const invalidate = useInvalidate([['super', 'menus']]);
  return useMutation({
    mutationFn: async (
      action:
        | { type: 'create'; data: Parameters<typeof superAdminApi.createMenu>[0] }
        | { type: 'update'; id: string; data: Parameters<typeof superAdminApi.updateMenu>[1] }
        | { type: 'deactivate'; id: string }
    ): Promise<unknown> => {
      if (action.type === 'create') return superAdminApi.createMenu(action.data);
      if (action.type === 'deactivate') return superAdminApi.deactivateMenu(action.id);
      return superAdminApi.updateMenu(action.id, action.data);
    },
    onSuccess: invalidate,
  });
}

export function useSuperUsers(params: { search?: string; status?: string; limit?: number } = {}) {
  return useQuery({
    queryKey: ['super', 'users', params],
    queryFn: async () => (await superAdminApi.listUsers(params)).data,
  });
}

export function useSuperUserAction() {
  const invalidate = useInvalidate([['super', 'users']]);
  return useMutation({
    mutationFn: (action: { type: 'create'; data: Parameters<typeof superAdminApi.createUser>[0] } | { type: 'update'; id: string; data: Parameters<typeof superAdminApi.updateUser>[1] }) =>
      action.type === 'create'
        ? superAdminApi.createUser(action.data)
        : superAdminApi.updateUser(action.id, action.data),
    onSuccess: invalidate,
  });
}

export function useSuperMonitoringOrders(params: NonNullable<Parameters<typeof superAdminApi.monitoringOrders>[0]> = {}) {
  return useQuery({
    queryKey: ['super', 'monitoring', params],
    enabled: !params.from || !params.to || params.from <= params.to,
    queryFn: async () => (await superAdminApi.monitoringOrders(params)).data,
  });
}

export function useSuperMonitoringOrder(id: string) {
  return useQuery({
    queryKey: ['super', 'monitoring', 'order', id],
    queryFn: () => superAdminApi.monitoringOrder(id),
    enabled: Boolean(id),
  });
}
