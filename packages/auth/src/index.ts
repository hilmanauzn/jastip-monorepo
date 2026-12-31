import { SignJWT, jwtVerify } from 'jose';
import * as bcrypt from 'bcryptjs';
import { FORBIDDEN_SLUGS, SLUG_REGEX } from '@jastip/shared-types';
import type { Request } from 'express';

export type PlatformRole = 'SUPER_ADMIN' | 'MEMBER';
export type MembershipRole = 'ADMIN_JASTIPER' | 'RE_JASTIPER';
export type Role = 'SUPER_ADMIN' | 'ADMIN_JASTIPER' | 'RE_JASTIPER';

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY = '7d';
const SELECT_TOKEN_EXPIRY = '10m';
const TRACKING_TOKEN_EXPIRY = '30m';

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET wajib diisi di production');
    }
    return new TextEncoder().encode('dev-only-jastip-secret');
  }
  return new TextEncoder().encode(secret);
}

// ============================================
// PASSWORD
// ============================================

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

// ============================================
// TOKENS
// ============================================

export interface StaffAccessClaims {
  kind: 'staff';
  type: 'access';
  userId: string;
  sessionVersion: number;
  email: string;
  name: string;
  platformRole: PlatformRole;
  activeTenantId: string | null;
  membershipRole: MembershipRole | null;
  tenantSlug: string | null;
}

export interface StaffRefreshClaims {
  kind: 'staff';
  type: 'refresh';
  userId: string;
  sessionVersion: number;
  platformRole: PlatformRole;
  activeTenantId: string | null;
  membershipRole: MembershipRole | null;
  tenantSlug: string | null;
}

export interface SelectTenantClaims {
  kind: 'staff';
  type: 'select';
  userId: string;
  sessionVersion: number;
  platformRole: PlatformRole;
}

export interface CustomerClaims {
  kind: 'customer';
  type: 'access' | 'refresh';
  customerId: string;
  tenantId: string;
  loginSequence: number;
}

export interface TrackingClaims {
  kind: 'tracking';
  type: 'tracking';
  orderId: string;
  tenantId: string;
}

export type AnyClaims =
  | StaffAccessClaims
  | StaffRefreshClaims
  | SelectTenantClaims
  | CustomerClaims
  | TrackingClaims;

export class AuthTokenError extends Error {
  constructor(message = 'Token tidak valid atau kedaluwarsa') {
    super(message);
    this.name = 'AuthTokenError';
  }
}

async function signClaims(payload: Record<string, unknown>, expiry: string): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(expiry)
    .sign(getJwtSecret());
}

export interface StaffUserLike {
  id: string;
  email: string;
  name: string;
  platformRole: PlatformRole | string;
  sessionVersion: number;
}

export interface MembershipLike {
  tenantId: string;
  role: MembershipRole | string;
  tenantSlug?: string | null;
}

export async function createStaffAccessToken(user: StaffUserLike, membership?: MembershipLike | null): Promise<string> {
  return signClaims(
    {
      kind: 'staff',
      type: 'access',
      userId: user.id,
      sessionVersion: user.sessionVersion,
      email: user.email,
      name: user.name,
      platformRole: user.platformRole as PlatformRole,
      activeTenantId: membership?.tenantId ?? null,
      membershipRole: (membership?.role ?? null) as MembershipRole | null,
      tenantSlug: membership?.tenantSlug ?? null,
    } satisfies StaffAccessClaims,
    ACCESS_TOKEN_EXPIRY
  );
}

export async function createStaffRefreshToken(user: StaffUserLike, membership?: MembershipLike | null): Promise<string> {
  return signClaims(
    {
      kind: 'staff',
      type: 'refresh',
      userId: user.id,
      sessionVersion: user.sessionVersion,
      platformRole: user.platformRole as PlatformRole,
      activeTenantId: membership?.tenantId ?? null,
      membershipRole: (membership?.role ?? null) as MembershipRole | null,
      tenantSlug: membership?.tenantSlug ?? null,
    } satisfies StaffRefreshClaims,
    REFRESH_TOKEN_EXPIRY
  );
}

export async function createSelectTenantToken(user: StaffUserLike): Promise<string> {
  return signClaims(
    {
      kind: 'staff',
      type: 'select',
      userId: user.id,
      sessionVersion: user.sessionVersion,
      platformRole: user.platformRole as PlatformRole,
    } satisfies SelectTenantClaims,
    SELECT_TOKEN_EXPIRY
  );
}

type CustomerSession = { id: string; tenantId: string; loginSequence: number };

export async function createCustomerAccessToken(customer: CustomerSession): Promise<string> {
  return signClaims(
    {
      kind: 'customer',
      type: 'access',
      customerId: customer.id,
      loginSequence: customer.loginSequence,
      tenantId: customer.tenantId,
    } satisfies CustomerClaims,
    ACCESS_TOKEN_EXPIRY
  );
}

export async function createCustomerRefreshToken(customer: CustomerSession): Promise<string> {
  return signClaims(
    {
      kind: 'customer',
      type: 'refresh',
      customerId: customer.id,
      loginSequence: customer.loginSequence,
      tenantId: customer.tenantId,
    } satisfies CustomerClaims,
    REFRESH_TOKEN_EXPIRY
  );
}

export async function createTrackingToken(orderId: string, tenantId: string): Promise<string> {
  return signClaims(
    { kind: 'tracking', type: 'tracking', orderId, tenantId } satisfies TrackingClaims,
    TRACKING_TOKEN_EXPIRY
  );
}

export async function verifyAnyToken(token: string): Promise<AnyClaims> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecret());
    if (payload.kind === 'staff' && !Number.isSafeInteger(payload.sessionVersion)) throw new AuthTokenError();
    if (payload.kind === 'customer' && (!Number.isSafeInteger(payload.loginSequence) || Number(payload.loginSequence) < 1)) throw new AuthTokenError();
    return payload as unknown as AnyClaims;
  } catch {
    throw new AuthTokenError();
  }
}

export async function verifyStaffAccessToken(token: string): Promise<StaffAccessClaims> {
  const claims = await verifyAnyToken(token);
  if (claims.kind !== 'staff' || claims.type !== 'access') throw new AuthTokenError('Token staff tidak valid');
  return claims;
}

export async function verifyStaffRefreshToken(token: string): Promise<StaffRefreshClaims> {
  const claims = await verifyAnyToken(token);
  if (claims.kind !== 'staff' || claims.type !== 'refresh') throw new AuthTokenError('Refresh token tidak valid');
  return claims;
}

export async function verifySelectTenantToken(token: string): Promise<SelectTenantClaims> {
  const claims = await verifyAnyToken(token);
  if (claims.kind !== 'staff' || claims.type !== 'select') throw new AuthTokenError('Token pilih tenant tidak valid');
  return claims;
}

export async function verifyCustomerToken(token: string, type: 'access' | 'refresh' = 'access'): Promise<CustomerClaims> {
  const claims = await verifyAnyToken(token);
  if (claims.kind !== 'customer' || claims.type !== type) throw new AuthTokenError('Token customer tidak valid');
  return claims;
}

export async function verifyTrackingToken(token: string): Promise<TrackingClaims> {
  const claims = await verifyAnyToken(token);
  if (claims.kind !== 'tracking' || claims.type !== 'tracking') throw new AuthTokenError('Token tracking tidak valid');
  return claims;
}

// ============================================
// RBAC — per action permissions
// ============================================

type PermissionsMap = Record<Role, readonly string[]>;

export const PERMISSIONS: PermissionsMap = {
  SUPER_ADMIN: [
    'platform:read',
    'tenant:manage',
    'domain:manage',
    'store:manage',
    'menu:manage_global',
    'user:manage',
    'membership:manage',
    'monitoring:read',
  ],
  ADMIN_JASTIPER: [
    'tenant:read',
    'tenant:update',
    'membership:manage',
    'qris:read',
    'qris:create',
    'qris:activate',
    'menu:read',
    'menu:manage_tenant',
    'menu:manage_custom',
    'order:read',
    'order:verify_payment',
    'order:reject_payment',
    'order:ready',
    'order:assign',
    'order:start',
    'order:complete',
    'order:fail',
    'proof:upload',
    'proof:read',
    'receipt:read',
    'report:read',
  ],
  RE_JASTIPER: [
    'pool:read',
    'pool:claim',
    'order:read',
    'order:start',
    'proof:upload',
    'proof:read',
    'receipt:read',
  ],
};

export function hasPermission(role: string | null | undefined, permission: string): boolean {
  if (!role) return false;
  const list = PERMISSIONS[role as Role];
  if (!list) return false;
  return list.includes(permission);
}

export function requirePermission(role: string | null | undefined, permission: string): void {
  if (!hasPermission(role, permission)) {
    const error = new Error(`Permission ditolak: ${permission}`) as Error & { status?: number; code?: string };
    error.status = 403;
    error.code = 'FORBIDDEN';
    throw error;
  }
}

// ============================================
// REQUEST HELPERS
// ============================================

export interface AuthenticatedRequest extends Request {
  user?: AnyClaims;
  staff?: StaffAccessClaims;
  customer?: CustomerClaims;
  tracking?: TrackingClaims;
  tenantId?: string;
  params: Record<string, string>;
  query: Record<string, string | string[] | undefined>;
}

export function extractTokenFromHeader(authHeader: string | undefined): string | null {
  if (!authHeader) return null;
  if (authHeader.toLowerCase().startsWith('bearer ')) return authHeader.slice(7).trim() || null;
  return null;
}

export function getHeader(req: Request, name: string): string | undefined {
  const header = req.headers[name.toLowerCase()];
  if (Array.isArray(header)) return header[0];
  return header;
}

export function extractBearerToken(req: Request): string | null {
  return extractTokenFromHeader(getHeader(req, 'authorization'));
}

// ============================================
// NORMALIZATION HELPERS
// ============================================

/** Normalize Indonesian phone number to +62...; null if invalid. */
export function normalizePhone(input: string | null | undefined): string | null {
  if (!input) return null;
  let raw = String(input).trim();
  const hasPlus = raw.startsWith('+');
  let digits = raw.replace(/[^\d]/g, '');
  if (!digits) return null;
  if (hasPlus && raw.startsWith('+62')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('62')) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0')) {
    digits = digits.slice(1);
  } else if (digits.startsWith('8')) {
    // local number without leading zero
  } else {
    return null;
  }
  if (!digits.startsWith('8')) return null;
  if (digits.length < 9 || digits.length > 14) return null;
  return `+62${digits}`;
}

export function normalizeEmail(input: string | null | undefined): string | null {
  if (!input) return null;
  const email = String(input).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null;
  return email;
}

export function validateTenantSlug(slug: string): string | null {
  if (!SLUG_REGEX.test(slug)) return 'Slug harus huruf kecil, angka, atau tanda hubung (3-32 karakter)';
  if ((FORBIDDEN_SLUGS as readonly string[]).includes(slug)) return 'Slug ini tidak boleh dipakai';
  return null;
}

export function normalizeHostname(host: string | undefined | null): string {
  if (!host) return '';
  return host.split(',')[0].trim().toLowerCase().replace(/:\d+$/, '');
}
