// Shared domain types & constants for Platform Jastip Multi-Tenant White-Label.

export const ORDER_STATUSES = [
  'WAITING_PAYMENT',
  'PAYMENT_VERIFIED',
  'READY_TO_PROCESS',
  'IN_PROCESS',
  'PURCHASE_PROOF_UPLOADED',
  'COMPLETED',
  'FAILED_EXPIRED',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  WAITING_PAYMENT: 'Menunggu Pembayaran',
  PAYMENT_VERIFIED: 'Pembayaran Diverifikasi',
  READY_TO_PROCESS: 'Siap Diproses',
  IN_PROCESS: 'Diproses',
  PURCHASE_PROOF_UPLOADED: 'Bukti Pembelian Diunggah',
  COMPLETED: 'Selesai',
  FAILED_EXPIRED: 'Gagal/Kadaluarsa',
};

export const TERMINAL_ORDER_STATUSES: OrderStatus[] = ['COMPLETED', 'FAILED_EXPIRED'];

export const TENANT_STATUSES = ['ONBOARDING', 'ACTIVE', 'SUSPENDED'] as const;
export type TenantStatus = (typeof TENANT_STATUSES)[number];

export const PLATFORM_ROLES = ['SUPER_ADMIN', 'MEMBER'] as const;
export type PlatformRole = (typeof PLATFORM_ROLES)[number];

export const MEMBERSHIP_ROLES = ['ADMIN_JASTIPER', 'RE_JASTIPER'] as const;
export type MembershipRole = (typeof MEMBERSHIP_ROLES)[number];

export const MEMBERSHIP_STATUSES = ['ACTIVE', 'SUSPENDED', 'REMOVED'] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

export const PAYMENT_STATUSES = ['SUBMITTED', 'VERIFIED', 'REJECTED'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const ASSIGNMENT_SOURCES = ['MANUAL_ASSIGN', 'POOL_CLAIM', 'SELF'] as const;
export type AssignmentSource = (typeof ASSIGNMENT_SOURCES)[number];

export const ASSIGNMENT_STATUSES = ['ACTIVE', 'RELEASED', 'COMPLETED', 'CANCELLED'] as const;
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number];

export const DOMAIN_TYPES = ['PLATFORM_SUBDOMAIN', 'CUSTOM'] as const;
export const DOMAIN_STATUSES = ['ACTIVE', 'PENDING', 'FAILED', 'DISABLED'] as const;

export const FORBIDDEN_SLUGS = [
  'www',
  'admin',
  'api',
  'app',
  'dashboard',
  'auth',
  'login',
  'register',
  'track',
  'status',
  'help',
  'support',
] as const;

export const SLUG_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])?$/;

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  description?: string | null;
  logoUrl?: string | null;
  primaryColor?: string | null;
  contactWhatsapp?: string | null;
  jastipFeePerItem: number;
  allowManualAssign: boolean;
  allowPoolClaim: boolean;
  settings?: string | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface Domain {
  id: string;
  tenantId: string;
  hostname: string;
  type: 'PLATFORM_SUBDOMAIN' | 'CUSTOM';
  isPrimary: boolean;
  status: 'ACTIVE' | 'PENDING' | 'FAILED' | 'DISABLED';
}

export interface StaffUser {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  platformRole: PlatformRole;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt?: Date | string;
  updatedAt?: Date | string;
}

export interface MembershipSummary {
  membershipId: string;
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  role: MembershipRole;
  status: MembershipStatus;
}

export interface Store {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  address?: string | null;
  imageUrl?: string | null;
  isActive: boolean;
}

export interface Menu {
  id: string;
  scope: 'GLOBAL' | 'TENANT_CUSTOM';
  tenantId?: string | null;
  storeId?: string | null;
  name: string;
  description?: string | null;
  category?: string | null;
  price: number;
  imageUrl?: string | null;
  isActive: boolean;
}

export interface StorefrontMenuItem {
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

export interface StorefrontContext {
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

export interface OrderItem {
  id: string;
  menuId?: string | null;
  storeId?: string | null;
  storeName?: string | null;
  menuName: string;
  menuPrice: number;
  jastipFeePerItem: number;
  quantity: number;
  lineTotal: number;
  notes?: string | null;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerNote?: string | null;
  status: OrderStatus;
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
  failureReason?: string | null;
  createdAt: string;
  items?: OrderItem[];
}

export interface ApiSuccess<T> {
  success: true;
  data: T;
  meta?: { page?: number; limit?: number; total?: number; totalPages?: number };
}

export interface ApiFailure {
  success: false;
  error: { code: string; message: string; details?: unknown };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;
