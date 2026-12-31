// API client for Platform Jastip Multi-Tenant White-Label.
// Staff requests use Bearer tokens; storefront requests send X-Tenant-Host.

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080').replace(/\/$/, '');

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface PageMeta {
  page?: number;
  limit?: number;
  total?: number;
}

export interface ApiResult<T> {
  data: T;
  meta?: PageMeta;
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  formData?: FormData;
  token?: string | null;
  tenantHost?: string;
  headers?: Record<string, string>;
};

const isBrowser = typeof window !== 'undefined';

export type SessionKind = 'staff' | 'customer';

const sessionKeys = {
  staff: ['access_token', 'refresh_token', 'active_context', 'selection_token', 'pending_memberships', 'staff_session_revision'],
  customer: ['customer_access_token', 'customer_refresh_token', 'customer_session_revision', 'dev_tenant_slug'],
};

function sessionSnapshot(kind: SessionKind) {
  return JSON.stringify(sessionKeys[kind].map(key => localStorage.getItem(key)));
}

const observed: Partial<Record<SessionKind, string>> = {};

export function watchSession(kind: SessionKind, onChange: () => void) {
  const sync = () => {
    const current = sessionSnapshot(kind);
    if (observed[kind] === current) return;
    observed[kind] = current;
    onChange();
  };
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || sessionKeys[kind].includes(event.key)) sync();
  };
  observed[kind] = sessionSnapshot(kind);
  window.addEventListener('storage', onStorage);
  window.addEventListener('pageshow', sync);
  window.addEventListener('focus', sync);
  window.addEventListener('jastip-session', sync);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener('pageshow', sync);
    window.removeEventListener('focus', sync);
    window.removeEventListener('jastip-session', sync);
    delete observed[kind];
  };
}

function publishSession(kind: SessionKind) {
  localStorage.setItem(`${kind}_session_revision`, String(Number(localStorage.getItem(`${kind}_session_revision`) || 0) + 1));
  window.dispatchEvent(new Event('jastip-session'));
}

export function checkSession(kind: SessionKind, before?: string) {
  if (!isBrowser) return;
  const current = sessionSnapshot(kind);
  if ((before !== undefined && current !== before) || (observed[kind] !== undefined && observed[kind] !== current)) {
    throw new ApiError(0, 'SESSION_CHANGED', 'Sesi berubah. Silakan coba lagi.');
  }
  return current;
}

export const tokenStore = {
  getStaffAccess(): string | null {
    return isBrowser ? localStorage.getItem('access_token') : null;
  },
  getStaffRefresh(): string | null {
    return isBrowser ? localStorage.getItem('refresh_token') : null;
  },
  setStaffTokens(accessToken: string, refreshToken: string, context?: unknown): void {
    if (!isBrowser) return;
    localStorage.removeItem('selection_token');
    localStorage.removeItem('pending_memberships');
    localStorage.removeItem('staff_logout_warning');
    localStorage.setItem('access_token', accessToken);
    localStorage.setItem('refresh_token', refreshToken);
    localStorage.setItem('active_context', JSON.stringify(context ?? {}));
    const opts = 'path=/; max-age=604800; SameSite=Lax';
    document.cookie = `access_token=${accessToken}; ${opts}`;
    document.cookie = `refresh_token=${refreshToken}; ${opts}`;
    publishSession('staff');
  },
  clearStaffTokens(warn = false): void {
    if (!isBrowser) return;
    clearStaffStorage();
    if (warn) localStorage.setItem('staff_logout_warning', '1');
    publishSession('staff');
  },
  setStaffSelection(token: string, memberships: MembershipDto[]): void {
    if (!isBrowser) return;
    clearStaffStorage();
    localStorage.setItem('selection_token', token);
    localStorage.setItem('pending_memberships', JSON.stringify(memberships));
    publishSession('staff');
  },
  getActiveContext<T = unknown>(): T | null {
    if (!isBrowser) return null;
    try {
      const raw = localStorage.getItem('active_context');
      return raw ? (JSON.parse(raw) as T) : null;
    } catch {
      return null;
    }
  },
  setActiveContext(value: unknown): void {
    if (!isBrowser) return;
    localStorage.setItem('active_context', JSON.stringify(value));
    publishSession('staff');
  },
  getCustomerAccess(): string | null {
    return isBrowser ? localStorage.getItem('customer_access_token') : null;
  },
  getCustomerRefresh(): string | null {
    return isBrowser ? localStorage.getItem('customer_refresh_token') : null;
  },
  setCustomerTokens(accessToken: string, refreshToken: string): void {
    if (!isBrowser) return;
    localStorage.removeItem('customer_logout_warning');
    localStorage.setItem('customer_access_token', accessToken);
    localStorage.setItem('customer_refresh_token', refreshToken);
    publishSession('customer');
  },
  clearCustomerTokens(): void {
    if (!isBrowser) return;
    localStorage.removeItem('customer_access_token');
    localStorage.removeItem('customer_refresh_token');
    publishSession('customer');
  },
};

function clearStaffStorage() {
  for (const key of sessionKeys.staff) {
    if (key !== 'staff_session_revision') localStorage.removeItem(key);
  }
  localStorage.removeItem('staff_logout_warning');
  document.cookie = 'access_token=; path=/; max-age=0';
  document.cookie = 'refresh_token=; path=/; max-age=0';
}

export function devTenantHost(): string {
  if (!isBrowser) return process.env.NEXT_PUBLIC_TENANT_HOST || 'demo.localhost';
  const host = window.location.host;
  const hostname = window.location.hostname;
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    const slug = localStorage.getItem('dev_tenant_slug') || process.env.NEXT_PUBLIC_DEV_TENANT || 'demo';
    return `${slug}.localhost`;
  }
  return host;
}

export async function apiFetch<T>(path: string, options: RequestOptions = {}): Promise<ApiResult<T>> {
  const kind = path.startsWith('/api/storefront/') ? 'customer' : 'staff';
  const session = checkSession(kind);
  const headers: Record<string, string> = { ...(options.headers || {}) };
  if (isBrowser && path === '/api/auth/select-tenant' && options.token !== tokenStore.getStaffAccess() && options.token !== localStorage.getItem('selection_token')) {
    throw new ApiError(0, 'SESSION_CHANGED', 'Sesi berubah. Silakan coba lagi.');
  }
  const isForm = Boolean(options.formData);
  if (kind === 'customer' && options.method === 'POST' && options.token === null && tokenStore.getCustomerRefresh() && path.startsWith('/api/storefront/orders')) {
    throw new ApiError(401, 'UNAUTHORIZED', 'Silakan masuk lagi.');
  }
  let body: BodyInit | undefined;
  if (options.formData) {
    body = options.formData;
  } else if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(options.body);
  }

  if (options.token !== null) {
    const token = options.token ?? (kind === 'staff' ? tokenStore.getStaffAccess() : tokenStore.getCustomerAccess());
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  if (options.tenantHost) {
    headers['X-Tenant-Host'] = options.tenantHost;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || 'GET',
      headers,
      body,
      signal: path.endsWith('/auth/logout') ? AbortSignal.timeout(10_000) : undefined,
    });
  } catch {
    checkSession(kind, session);
    throw new ApiError(0, 'NETWORK_ERROR', 'Tidak dapat terhubung ke server');
  }

  let payload: unknown = undefined;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    payload = await response.json().catch(() => undefined);
  } else {
    payload = await response.text().catch(() => '');
  }

  checkSession(kind, session);
  if (!response.ok) {
    if (kind === 'staff' && response.status === 401 && headers.Authorization && path !== '/api/auth/logout') {
      tokenStore.clearStaffTokens();
    }
    const err = payload as { error?: { code?: string; message?: string; details?: unknown }; message?: string } | undefined;
    throw new ApiError(
      response.status,
      err?.error?.code || `HTTP_${response.status}`,
      err?.error?.message || err?.message || `HTTP ${response.status}`,
      err?.error?.details
    );
  }

  const envelope = payload as { data?: T; meta?: PageMeta } | undefined;
  return { data: (envelope?.data ?? (payload as T)), meta: envelope?.meta };
}

async function apiData<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const result = await apiFetch<T>(path, options);
  return result.data;
}

function qs(params: Record<string, unknown>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : '';
}

// ============================================
// STORE FRONT
// ============================================

function storefrontPath(path: string): string {
  return `/api/storefront${path}`;
}

function storefrontOptions(token?: string | null): RequestOptions {
  return { tenantHost: devTenantHost(), token: token === undefined ? tokenStore.getCustomerAccess() : token };
}

export const storefrontApi = {
  context: () => apiData<StorefrontContextDto>(storefrontPath('/context'), storefrontOptions()),
  catalog: (params: { storeId?: string; category?: string; q?: string } = {}) =>
    apiData<CatalogItemDto[]>(storefrontPath(`/catalog${qs(params)}`), storefrontOptions()),
  createOrder: (payload: {
    attemptKey: string;
    items: Array<{ menuId: string; quantity: number; notes?: string | null }>;
    customer: { name: string; phone: string; note?: string | null };
  }) =>
    apiData<CreateOrderResultDto>(storefrontPath('/orders'), {
      ...storefrontOptions(),
      method: 'POST',
      body: payload,
    }),
  getOrder: (accessToken: string) =>
    apiData<StorefrontOrderDto>(storefrontPath(`/orders/${accessToken}`), storefrontOptions()),
  uploadPayment: (accessToken: string, file: File, senderName: string, note: string) => {
    const form = new FormData();
    form.append('proof', file);
    form.append('senderName', senderName);
    if (note) form.append('note', note);
    return apiData<PaymentDto>(storefrontPath(`/orders/${accessToken}/payments`), {
      ...storefrontOptions(),
      method: 'POST',
      formData: form,
    });
  },
  trackingVerify: (payload: { resiNumber?: string; trackingToken?: string; phone: string }) =>
    apiData<{ trackingAccessToken: string; expiresInSeconds: number }>(storefrontPath('/tracking/verify'), {
      ...storefrontOptions(),
      method: 'POST',
      body: payload,
    }),
  trackingOrder: (trackingToken: string) =>
    apiData<TrackingOrderDto>(storefrontPath('/tracking/order'), {
      ...storefrontOptions(),
      token: trackingToken,
    }),
  customerRegister: (payload: { name: string; phone: string; email?: string; password: string }) =>
    apiData<CustomerAuthResultDto>(storefrontPath('/auth/register'), {
      ...storefrontOptions(null),
      method: 'POST',
      body: payload,
    }),
  customerLogin: (payload: { identifier: string; password: string }) =>
    apiData<CustomerAuthResultDto>(storefrontPath('/auth/login'), {
      ...storefrontOptions(null),
      method: 'POST',
      body: payload,
    }),
  customerRefresh: (refreshToken: string) =>
    apiData<{ accessToken: string; refreshToken: string }>(storefrontPath('/auth/refresh'), {
      ...storefrontOptions(null),
      method: 'POST',
      body: { refreshToken },
    }),
  customerLogout: async () => {
    checkSession('customer');
    const options = storefrontOptions(tokenStore.getCustomerRefresh() || tokenStore.getCustomerAccess());
    if (isBrowser) localStorage.setItem('customer_logout_warning', '1');
    tokenStore.clearCustomerTokens();
    const session = checkSession('customer');
    const result = await apiData<{ loggedOut: boolean }>(storefrontPath('/auth/logout'), {
      ...options,
      method: 'POST',
    });
    checkSession('customer', session);
    if (result?.loggedOut !== true) throw new Error('Server belum mengonfirmasi keluar.');
    if (isBrowser) {
      localStorage.removeItem('customer_logout_warning');
      window.dispatchEvent(new Event('jastip-customer-logout-confirmed'));
    }
    return result;
  },
  customerMe: () =>
    apiData<{ customer: CustomerDto; tenant: { id: string; name: string; slug: string } }>(
      storefrontPath('/auth/me'),
      storefrontOptions()
    ),
  meOrders: () => apiData<MeOrderDto[]>(storefrontPath('/me/orders'), storefrontOptions()),
  meOrder: (id: string) => apiData<StorefrontOrderDto>(storefrontPath(`/me/orders/${id}`), storefrontOptions()),
};

export async function downloadWithAuth(path: string, token?: string | null, tenantHost?: string): Promise<Blob> {
  const headers: Record<string, string> = {};
  const kind = path.startsWith('/api/storefront/') ? 'customer' : 'staff';
  const session = checkSession(kind);
  const auth = token === undefined ? (kind === 'staff' ? tokenStore.getStaffAccess() : tokenStore.getCustomerAccess()) : token;
  if (auth) headers.Authorization = `Bearer ${auth}`;
  if (tenantHost) headers['X-Tenant-Host'] = tenantHost;
  const res = await fetch(`${API_BASE_URL}${path}`, { headers });
  checkSession(kind, session);
  if (!res.ok) {
    if (kind === 'staff' && res.status === 401 && auth) tokenStore.clearStaffTokens();
    throw new ApiError(res.status, 'DOWNLOAD_FAILED', 'Gagal mengunduh file');
  }
  const blob = await res.blob();
  checkSession(kind, session);
  return blob;
}

// ============================================
// STAFF AUTH
// ============================================

export interface StaffUserDto {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  platformRole: 'SUPER_ADMIN' | 'MEMBER';
  status: string;
}

export interface MembershipDto {
  id: string;
  tenantId: string;
  userId: string;
  role: 'ADMIN_JASTIPER' | 'RE_JASTIPER';
  status: string;
  tenant?: { id: string; name: string; slug: string; status: string };
  user?: { id: string; name: string; email: string; phone?: string | null };
  activeAssignmentCount?: number;
}

export interface StaffLoginResult {
  accessToken?: string;
  refreshToken?: string;
  selectionToken?: string;
  requiresTenantSelection?: boolean;
  user: StaffUserDto;
  memberships?: MembershipDto[];
  activeContext?: {
    platformRole?: string;
    tenantId?: string;
    tenantSlug?: string;
    role?: string;
    activeTenantId?: string | null;
    membershipRole?: string | null;
  };
}

export const staffAuthApi = {
  login: (email: string, password: string) =>
    apiData<StaffLoginResult>('/api/auth/login', { method: 'POST', body: { email, password }, token: null }),
  selectTenant: (tenantId: string, token: string) =>
    apiData<StaffLoginResult>('/api/auth/select-tenant', {
      method: 'POST',
      body: { tenantId },
      token,
    }),
  refresh: (refreshToken: string) =>
    apiData<{ accessToken: string; refreshToken: string }>('/api/auth/refresh', {
      method: 'POST',
      body: { refreshToken },
      token: null,
    }),
  logout: async () => {
    checkSession('staff');
    const token = tokenStore.getStaffRefresh() || tokenStore.getStaffAccess();
    tokenStore.clearStaffTokens(true);
    const session = checkSession('staff');
    const result = await apiData<{ loggedOut: boolean }>('/api/auth/logout', { method: 'POST', token });
    checkSession('staff', session);
    if (isBrowser && result?.loggedOut === true) {
      localStorage.removeItem('staff_logout_warning');
      window.dispatchEvent(new Event('jastip-logout-confirmed'));
    }
    return result;
  },
  me: () =>
    apiData<{
      user: StaffUserDto;
      activeContext: { platformRole: string; activeTenantId: string | null; membershipRole: string | null; tenantSlug: string | null };
      memberships: MembershipDto[];
    }>('/api/auth/me'),
};

// ============================================
// DTOs
// ============================================

export interface StorefrontContextDto {
  tenantId: string;
  name: string;
  slug: string;
  description: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  contactWhatsapp: string | null;
  jastipFeePerItem: number;
  allowManualAssign: boolean;
  allowPoolClaim: boolean;
  hostname: string;
  qrisReady: boolean;
}

export interface CatalogItemDto {
  menuId: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  category: string | null;
  store: { id: string; name: string; slug: string } | null;
  price: number;
  jastipFeePerItem: number;
  isAvailable: boolean;
}

export interface CreateOrderResultDto {
  orderId: string;
  orderNumber: string;
  accessToken: string;
  status: string;
  statusLabel: string;
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
  items: Array<{
    menuName: string;
    storeName: string | null;
    menuPrice: number;
    jastipFeePerItem: number;
    quantity: number;
    lineTotal: number;
    notes: string | null;
  }>;
  qris: { qrisImageUrl: string; merchantName: string | null; label: string };
  paymentInstructions: string;
}

export interface PaymentDto {
  id: string;
  status: string;
  amount: number;
  senderName: string;
  customerNote?: string | null;
  submittedAt: string;
  rejectionReason?: string | null;
  proofUrl?: string;
}

export interface ProofDto {
  id: string;
  fileUrl: string;
  fileName: string;
  mimeType: string;
  note: string | null;
  createdAt: string;
  uploadedBy?: { id: string; name: string; email: string } | null;
}

export interface OrderItemDto {
  id?: string;
  menuName: string;
  storeName: string | null;
  menuPrice: number;
  jastipFeePerItem: number;
  quantity: number;
  lineTotal: number;
  notes: string | null;
}

export interface TimelineDto {
  fromStatus: string | null;
  toStatus: string;
  toStatusLabel?: string;
  note: string | null;
  createdAt: string;
}

export interface OrderDetailDto {
  id: string;
  orderNumber: string;
  status: string;
  statusLabel: string;
  customer: { name: string; phone: string; note: string | null; account?: { id: string; email: string | null } | null };
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
  failureReason: string | null;
  createdAt: string;
  paidVerifiedAt: string | null;
  readyAt: string | null;
  completedAt: string | null;
  qris?: { id?: string; label: string; merchantName: string | null; qrisImageUrl: string };
  items: OrderItemDto[];
  payments?: PaymentDto[];
  latestPayment?: PaymentDto | null;
  receipt: { receiptNumber: string; generatedAt: string; fileName: string; mimeType: string; url: string | null } | null;
  resi: { resiNumber: string; createdAt: string } | null;
  proofs: ProofDto[];
  proofPrivacyWarning: string;
  timeline: TimelineDto[];
  assignments?: Array<{
    id: string;
    source: string;
    status: string;
    assignedAt: string;
    releaseReason?: string | null;
    assignee: { id: string; name: string; email?: string } | null;
    assignedBy: { id: string; name: string } | null;
  }>;
}

export interface StorefrontOrderDto {
  id: string;
  orderNumber: string;
  status: string;
  statusLabel: string;
  customer: { name: string; phone: string; note: string | null };
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
  failureReason: string | null;
  createdAt: string;
  qris: { qrisImageUrl: string; merchantName: string | null; label: string };
  items: OrderItemDto[];
  latestPayment: PaymentDto | null;
  payments: PaymentDto[];
  receipt: { receiptNumber: string; generatedAt: string; fileName: string; mimeType: string; url: string | null } | null;
  resi: { resiNumber: string; createdAt: string } | null;
  proofs: ProofDto[];
  proofPrivacyWarning: string;
  timeline: TimelineDto[];
}

export interface TrackingOrderDto {
  orderNumber: string;
  status: string;
  statusLabel: string;
  failureReason: string | null;
  resi: { resiNumber: string; createdAt: string } | null;
  customerName: string;
  items: OrderItemDto[];
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
  receipt: { receiptNumber: string; generatedAt: string; fileName: string; mimeType: string; url: string | null } | null;
  proofs: ProofDto[];
  proofPrivacyWarning: string;
  timeline: TimelineDto[];
}

export interface CustomerDto {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  status: string;
  createdAt?: string;
}

export interface CustomerAuthResultDto {
  customer: CustomerDto;
  accessToken: string;
  refreshToken: string;
}

export interface MeOrderDto {
  id: string;
  orderNumber: string;
  status: string;
  statusLabel: string;
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
  failureReason: string | null;
  createdAt: string;
  items: OrderItemDto[];
  receiptNumber: string | null;
  resiNumber: string | null;
}

export interface AdminOrderSummaryDto {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerNote: string | null;
  status: string;
  statusLabel: string;
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
  failureReason: string | null;
  createdAt: string;
  readyAt: string | null;
  proofUploadedAt: string | null;
  itemCount: number;
  items: Array<{ menuName: string; quantity: number; notes: string | null }>;
  resiNumber: string | null;
  activeAssignment: { id: string; source: string; assignee: { id: string; name: string } | null } | null;
}

// ============================================
// ADMIN JASTIPER
// ============================================

export interface AdminTenantDto {
  id: string;
  name: string;
  slug: string;
  status: string;
  description: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  contactWhatsapp: string | null;
  jastipFeePerItem: number;
  allowManualAssign: boolean;
  allowPoolClaim: boolean;
  domains?: Array<{ id: string; hostname: string; type: string; isPrimary: boolean; status: string }>;
}

export interface AdminQrisDto {
  id: string;
  label: string;
  merchantName: string | null;
  qrisImageUrl: string;
  isActive: boolean;
  deactivatedAt: string | null;
  createdAt: string;
}

export interface AdminMenuDto {
  id: string;
  scope: string;
  storeId: string | null;
  store: { id: string; name: string; slug: string; isActive?: boolean } | null;
  name: string;
  description: string | null;
  category: string | null;
  price: number;
  imageUrl: string | null;
  isActive: boolean;
}

export interface AdminTenantMenuDto {
  id: string;
  menuId: string;
  isAvailable: boolean;
  sortOrder: number;
  menu: AdminMenuDto;
  jastipFeePerItem: number;
}

export interface AdminReportsDto {
  range: { from: string; to: string; timezone: string };
  orders: {
    total: number;
    byStatus: Record<string, number>;
    completedGrandTotal: number;
    completedJastipTotal: number;
  };
  rejastipers: Array<{
    userId: string;
    name: string;
    completedOrders: number;
    activeOrders: number;
    lastActiveAt: string | null;
  }>;
  self: {
    completedOrders: number;
    activeOrders: number;
    lastActiveAt: string | null;
  };
}

export const adminApi = {
  getTenant: () => apiData<AdminTenantDto>('/api/admin/tenant'),
  updateTenant: (data: Partial<Pick<AdminTenantDto, 'name' | 'description' | 'logoUrl' | 'primaryColor' | 'contactWhatsapp' | 'jastipFeePerItem' | 'allowManualAssign' | 'allowPoolClaim'>>) =>
    apiData<AdminTenantDto>('/api/admin/tenant', { method: 'PATCH', body: data }),
  listMembers: (role?: string) => apiData<MembershipDto[]>(`/api/admin/members${qs({ role })}`),
  listAssignableMembers: () => apiData<MembershipDto[]>('/api/admin/members?assignable=true'),
  addRejastiper: (data: { email: string; name?: string; phone?: string; password?: string }) =>
    apiData<MembershipDto>('/api/admin/rejastipers', { method: 'POST', body: data }),
  updateMember: (membershipId: string, status: 'ACTIVE' | 'SUSPENDED' | 'REMOVED') =>
    apiData<MembershipDto>(`/api/admin/members/${membershipId}`, { method: 'PATCH', body: { status } }),
  dashboardSummary: () =>
    apiData<{
      tenant: { id: string; name: string; slug: string; jastipFeePerItem: number };
      byStatus: Record<string, number>;
      counts: Record<string, number>;
      qrisActiveCount: number;
      menuCount: number;
    }>('/api/admin/dashboard/summary'),
  listQris: () => apiData<AdminQrisDto[]>('/api/admin/qris-accounts'),
  uploadQris: (file: File, label: string, merchantName: string) => {
    const form = new FormData();
    form.append('qris', file);
    form.append('label', label);
    if (merchantName) form.append('merchantName', merchantName);
    return apiData<AdminQrisDto>('/api/admin/qris-accounts', { method: 'POST', formData: form });
  },
  activateQris: (id: string) => apiData<AdminQrisDto>(`/api/admin/qris-accounts/${id}/activate`, { method: 'POST' }),
  listGlobalMenus: (params: { search?: string; storeId?: string } = {}) =>
    apiData<AdminMenuDto[]>(`/api/admin/global-menus${qs(params)}`),
  listTenantMenus: () => apiData<AdminTenantMenuDto[]>('/api/admin/tenant-menus'),
  addTenantMenu: (menuId: string) =>
    apiData<AdminTenantMenuDto>('/api/admin/tenant-menus', { method: 'POST', body: { menuId } }),
  updateTenantMenu: (id: string, data: { isAvailable?: boolean; sortOrder?: number }) =>
    apiData<AdminTenantMenuDto>(`/api/admin/tenant-menus/${id}`, { method: 'PATCH', body: data }),
  deleteTenantMenu: (id: string) => apiData<{ deleted: boolean }>(`/api/admin/tenant-menus/${id}`, { method: 'DELETE' }),
  listCustomMenus: () => apiData<AdminMenuDto[]>('/api/admin/custom-menus'),
  createCustomMenu: (data: { name: string; description?: string; category?: string; price: number; imageUrl?: string; storeId?: string | null }) =>
    apiData<AdminMenuDto>('/api/admin/custom-menus', { method: 'POST', body: data }),
  updateCustomMenu: (id: string, data: Partial<{ name: string; description: string | null; category: string | null; price: number; imageUrl: string | null; storeId: string | null }>) =>
    apiData<AdminMenuDto>(`/api/admin/custom-menus/${id}`, { method: 'PATCH', body: data }),
  deleteCustomMenu: (id: string) => apiData<{ deactivated: boolean }>(`/api/admin/custom-menus/${id}`, { method: 'DELETE' }),
  listOrders: (params: { status?: string; from?: string; to?: string; search?: string; page?: number; limit?: number } = {}) =>
    apiFetch<AdminOrderSummaryDto[]>(`/api/admin/orders${qs(params)}`),
  getOrder: (id: string) => apiData<OrderDetailDto>(`/api/admin/orders/${id}`),
  verifyPayment: (orderId: string, paymentId: string) =>
    apiData<{ order: OrderDetailDto; receiptUrl: string; receiptNumber: string | null; resiNumber: string; trackingToken: string; trackingPath: string }>(
      `/api/admin/orders/${orderId}/payments/${paymentId}/verify`,
      { method: 'POST' }
    ),
  rejectPayment: (orderId: string, paymentId: string, reason: string) =>
    apiData<OrderDetailDto>(`/api/admin/orders/${orderId}/payments/${paymentId}/reject`, { method: 'POST', body: { reason } }),
  markReady: (orderId: string) => apiData<OrderDetailDto>(`/api/admin/orders/${orderId}/ready`, { method: 'POST' }),
  assignOrder: (orderId: string, assigneeUserId: string, expectedAssignmentId: string | null) =>
    apiData<OrderDetailDto>(`/api/admin/orders/${orderId}/assign`, { method: 'POST', body: { assigneeUserId, expectedAssignmentId } }),
  startOrder: (orderId: string) => apiData<OrderDetailDto>(`/api/admin/orders/${orderId}/start`, { method: 'POST' }),
  uploadProof: (orderId: string, file: File, note: string) => {
    const form = new FormData();
    form.append('proof', file);
    if (note) form.append('note', note);
    return apiData<OrderDetailDto>(`/api/admin/orders/${orderId}/proof-of-purchase`, { method: 'POST', formData: form });
  },
  completeOrder: (orderId: string) => apiData<OrderDetailDto>(`/api/admin/orders/${orderId}/complete`, { method: 'POST' }),
  failOrder: (orderId: string, reason: string) =>
    apiData<OrderDetailDto>(`/api/admin/orders/${orderId}/fail`, { method: 'POST', body: { reason } }),
  receiptPath: (orderId: string) => `/api/admin/orders/${orderId}/receipt`,
  getReportSummary: (params: { from?: string; to?: string } = {}) =>
    apiData<AdminReportsDto>(`/api/admin/reports/summary${qs(params)}`),
};

// ============================================
// RE-JASTIPER
// ============================================

export type RejastiperOrderDetailDto = Omit<OrderDetailDto, 'payments' | 'latestPayment' | 'timeline'> & {
  timeline: Pick<TimelineDto, 'toStatus' | 'createdAt'>[];
};

export interface PoolOrderDto {
  id: string;
  orderNumber: string;
  status: string;
  items: Array<{ menuName: string; quantity: number; notes: string | null }>;
  itemCount: number;
  customerNote: string | null;
  resiNumber: string | null;
  readyAt: string | null;
  createdAt: string;
}

export const rejastiperApi = {
  summary: () =>
    apiData<{
      tenant: { id: string; name: string; slug: string; allowPoolClaim: boolean; allowManualAssign: boolean };
      counts: { pool: number; activeOrders: number; completedOrders: number };
      poolEnabled: boolean;
    }>('/api/rejastiper/dashboard/summary'),
  pool: () => apiData<PoolOrderDto[]>('/api/rejastiper/pool'),
  claim: (orderId: string) => apiData<RejastiperOrderDetailDto>(`/api/rejastiper/pool/${orderId}/claim`, { method: 'POST' }),
  listOrders: (status?: string) => apiData<AdminOrderSummaryDto[]>(`/api/rejastiper/orders${qs({ status })}`),
  getOrder: (id: string) => apiData<RejastiperOrderDetailDto>(`/api/rejastiper/orders/${id}`),
  startOrder: (id: string) => apiData<RejastiperOrderDetailDto>(`/api/rejastiper/orders/${id}/start`, { method: 'POST' }),
  uploadProof: (id: string, file: File, note: string) => {
    const form = new FormData();
    form.append('proof', file);
    if (note) form.append('note', note);
    return apiData<RejastiperOrderDetailDto>(`/api/rejastiper/orders/${id}/proof-of-purchase`, { method: 'POST', formData: form });
  },
  receiptPath: (id: string) => `/api/rejastiper/orders/${id}/receipt`,
};

// ============================================
// SUPER ADMIN
// ============================================

export interface SuperTenantDto {
  id: string;
  name: string;
  slug: string;
  status: string;
  description: string | null;
  jastipFeePerItem: number;
  allowManualAssign: boolean;
  allowPoolClaim: boolean;
  createdAt: string;
  domains: Array<{ id: string; hostname: string; type: string; isPrimary: boolean; status: string }>;
  counts?: { orders: number; memberships: number; tenantMenus: number };
  memberships?: MembershipDto[];
  qrisAccounts?: Array<{ id: string; label: string; merchantName: string | null; isActive: boolean }>;
  orderSummary?: { total: number; byStatus: Record<string, number> };
}

export interface StoreDto {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  address: string | null;
  imageUrl: string | null;
  isActive: boolean;
}

export const superAdminApi = {
  listTenants: (params: { search?: string; status?: string; page?: number; limit?: number } = {}) =>
    apiFetch<SuperTenantDto[]>(`/api/super-admin/tenants${qs(params)}`),
  createTenant: (data: { name: string; slug: string; description?: string }) =>
    apiData<SuperTenantDto>('/api/super-admin/tenants', { method: 'POST', body: data }),
  getTenant: (id: string) => apiData<SuperTenantDto>(`/api/super-admin/tenants/${id}`),
  updateTenant: (id: string, data: { name?: string; description?: string | null; slug?: string }) =>
    apiData<SuperTenantDto>(`/api/super-admin/tenants/${id}`, { method: 'PATCH', body: data }),
  activateTenant: (id: string) => apiData<SuperTenantDto>(`/api/super-admin/tenants/${id}/activate`, { method: 'POST' }),
  suspendTenant: (id: string) => apiData<SuperTenantDto>(`/api/super-admin/tenants/${id}/suspend`, { method: 'POST' }),
  tenantDomains: (id: string) => apiData<Array<{ id: string; hostname: string; type: string; isPrimary: boolean; status: string }>>(`/api/super-admin/tenants/${id}/domains`),
  listDomains: () =>
    apiData<Array<{ id: string; hostname: string; type: string; isPrimary: boolean; status: string; tenant: { id: string; name: string; slug: string; status: string } }>>(
      '/api/super-admin/domains'
    ),
  listMembers: (tenantId: string) => apiData<MembershipDto[]>(`/api/super-admin/tenants/${tenantId}/members`),
  addMember: (tenantId: string, userId: string, role: 'ADMIN_JASTIPER' | 'RE_JASTIPER') =>
    apiData<MembershipDto>(`/api/super-admin/tenants/${tenantId}/members`, { method: 'POST', body: { userId, role } }),
  updateMember: (tenantId: string, membershipId: string, status: 'ACTIVE' | 'SUSPENDED' | 'REMOVED') =>
    apiData<MembershipDto>(`/api/super-admin/tenants/${tenantId}/members/${membershipId}`, { method: 'PATCH', body: { status } }),
  listStores: () => apiData<Array<StoreDto & { _count?: { menus: number } }>>('/api/super-admin/stores'),
  createStore: (data: { name: string; slug: string; description?: string; address?: string; imageUrl?: string }) =>
    apiData<StoreDto>('/api/super-admin/stores', { method: 'POST', body: data }),
  updateStore: (id: string, data: Partial<{ name: string; slug: string; description: string | null; address: string | null; imageUrl: string | null; isActive: boolean }>) =>
    apiData<StoreDto>(`/api/super-admin/stores/${id}`, { method: 'PATCH', body: data }),
  deactivateStore: (id: string) => apiData<{ deactivated: boolean }>(`/api/super-admin/stores/${id}`, { method: 'DELETE' }),
  listMenus: (params: { search?: string; storeId?: string } = {}) =>
    apiData<AdminMenuDto[]>(`/api/super-admin/menus${qs(params)}`),
  createMenu: (data: { storeId: string; name: string; description?: string; category?: string; price: number; imageUrl?: string }) =>
    apiData<AdminMenuDto>('/api/super-admin/menus', { method: 'POST', body: data }),
  updateMenu: (id: string, data: Partial<{ name: string; description: string | null; category: string | null; price: number; imageUrl: string | null; storeId: string; isActive: boolean }>) =>
    apiData<AdminMenuDto>(`/api/super-admin/menus/${id}`, { method: 'PATCH', body: data }),
  deactivateMenu: (id: string) => apiData<{ deactivated: boolean }>(`/api/super-admin/menus/${id}`, { method: 'DELETE' }),
  listUsers: (params: { search?: string; status?: string; page?: number; limit?: number } = {}) =>
    apiFetch<Array<StaffUserDto & { membershipCount: number }>>(`/api/super-admin/users${qs(params)}`),
  createUser: (data: { email: string; password: string; name: string; phone?: string; platformRole?: 'SUPER_ADMIN' | 'MEMBER' }) =>
    apiData<StaffUserDto>('/api/super-admin/users', { method: 'POST', body: data }),
  getUser: (id: string) => apiData<StaffUserDto & { memberships: MembershipDto[] }>(`/api/super-admin/users/${id}`),
  updateUser: (id: string, data: Partial<{ name: string; phone: string | null; status: 'ACTIVE' | 'SUSPENDED'; platformRole: 'SUPER_ADMIN' | 'MEMBER'; emergency: boolean }>) =>
    apiData<StaffUserDto>(`/api/super-admin/users/${id}`, { method: 'PATCH', body: data }),
  monitoringSummary: () =>
    apiData<{
      tenants: { active: number; suspended: number };
      stores: number;
      globalMenus: number;
      ordersByStatus: Record<string, number>;
      recentOrders: Array<{ id: string; orderNumber: string; tenant: { id: string; name: string; slug: string }; status: string; grandTotal: number; createdAt: string }>;
    }>('/api/super-admin/monitoring/summary'),
  monitoringOrders: (params: { tenantId?: string; status?: string; from?: string; to?: string; search?: string; page?: number; limit?: number } = {}) =>
    apiFetch<Array<{
      id: string;
      orderNumber: string;
      tenant: { id: string; name: string; slug: string };
      customerName: string;
      customerPhone: string;
      status: string;
      subtotal: number;
      jastipTotal: number;
      grandTotal: number;
      createdAt: string;
      itemCount: number;
      paymentAttempts: number;
      resiNumber: string | null;
      receiptNumber: string | null;
    }>>(`/api/super-admin/monitoring/orders${qs(params)}`),
  monitoringOrder: (id: string) => apiData<Record<string, unknown>>(`/api/super-admin/monitoring/orders/${id}`),
};
