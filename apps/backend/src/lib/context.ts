import type { NextFunction, Request, Response } from 'express';
import {
  verifyStaffAccessToken,
  verifyCustomerToken,
  verifyTrackingToken,
  type StaffAccessClaims,
  type CustomerClaims,
  type TrackingClaims,
  normalizeHostname,
} from '@jastip/auth';
import { prisma } from './prisma';
import { AppError, forbidden, notFound, unauthorized } from './http';

export interface StaffContext {
  claims: StaffAccessClaims;
  user: {
    id: string;
    email: string;
    name: string;
    platformRole: string;
    status: string;
  };
  tenantId: string;
  membershipRole: 'ADMIN_JASTIPER' | 'RE_JASTIPER';
  tenant: {
    id: string;
    slug: string;
    name: string;
    status: string;
    allowManualAssign: boolean;
    allowPoolClaim: boolean;
    jastipFeePerItem: number;
  };
}

export interface StorefrontTenantContext {
  id: string;
  slug: string;
  name: string;
  status: string;
  description: string | null;
  logoUrl: string | null;
  primaryColor: string | null;
  contactWhatsapp: string | null;
  jastipFeePerItem: number;
  allowManualAssign: boolean;
  allowPoolClaim: boolean;
  settings: unknown;
  hostname: string;
}

export interface RequestContext extends Request {
  staff?: StaffContext;
  customer?: {
    claims: CustomerClaims;
    customer: {
      id: string;
      tenantId: string;
      name: string;
      phone: string;
      email: string | null;
      status: string;
      createdAt: Date;
    };
  };
  tracking?: TrackingClaims;
  storefrontTenant?: StorefrontTenantContext;
  storefrontHost?: string;
  query: Record<string, string | string[] | undefined>;
  params: Record<string, string>;
  body: unknown;
}

export function bearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.toLowerCase().startsWith('bearer ')) {
    return header.slice(7).trim() || null;
  }
  const cookie = (req as Request & { cookies?: Record<string, string> }).cookies?.access_token;
  return cookie || null;
}

export async function loadStaff(req: Request): Promise<StaffContext> {
  const token = bearerToken(req);
  if (!token) throw unauthorized();
  let claims: StaffAccessClaims;
  try {
    claims = await verifyStaffAccessToken(token);
  } catch {
    throw unauthorized('Token tidak valid atau kedaluwarsa');
  }
  const user = await prisma.user.findUnique({
    where: { id: claims.userId },
    select: { id: true, email: true, name: true, platformRole: true, status: true, sessionVersion: true },
  });
  if (!user || user.status !== 'ACTIVE' || user.sessionVersion !== claims.sessionVersion || user.platformRole !== claims.platformRole) {
    throw unauthorized('Sesi tidak valid');
  }

  if (user.platformRole !== 'MEMBER' || !claims.activeTenantId || !claims.membershipRole) {
    throw forbidden('Token tidak memiliki tenant aktif');
  }

  const membership = await prisma.tenantMembership.findUnique({
    where: { tenantId_userId: { tenantId: claims.activeTenantId, userId: user.id } },
    include: { tenant: true },
  });
  if (!membership || membership.status !== 'ACTIVE') {
    throw forbidden('Membership tidak aktif');
  }
  if (membership.tenant.status !== 'ACTIVE') {
    throw forbidden('Tenant tidak aktif');
  }
  if (membership.role !== claims.membershipRole) {
    throw forbidden('Role membership berubah, silakan login ulang');
  }

  return {
    claims,
    user,
    tenantId: membership.tenantId,
    membershipRole: membership.role as 'ADMIN_JASTIPER' | 'RE_JASTIPER',
    tenant: {
      id: membership.tenant.id,
      slug: membership.tenant.slug,
      name: membership.tenant.name,
      status: membership.tenant.status,
      allowManualAssign: membership.tenant.allowManualAssign,
      allowPoolClaim: membership.tenant.allowPoolClaim,
      jastipFeePerItem: membership.tenant.jastipFeePerItem,
    },
  };
}

/** Middleware for /api/super-admin/* */
export async function requireSuperAdmin(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    const token = bearerToken(req);
    if (!token) throw unauthorized();
    let claims: StaffAccessClaims;
    try {
      claims = await verifyStaffAccessToken(token);
    } catch {
      throw unauthorized('Token tidak valid atau kedaluwarsa');
    }
    const user = await prisma.user.findUnique({
      where: { id: claims.userId },
      select: { id: true, email: true, name: true, platformRole: true, status: true, sessionVersion: true },
    });
    if (!user || user.status !== 'ACTIVE' || user.sessionVersion !== claims.sessionVersion || user.platformRole !== claims.platformRole) {
      throw unauthorized('Sesi tidak valid');
    }
    if (user.platformRole !== 'SUPER_ADMIN' || claims.activeTenantId || claims.membershipRole) throw forbidden('Khusus Super Admin');
    (req as RequestContext).staff = {
      claims,
      user,
      tenantId: '',
      membershipRole: 'ADMIN_JASTIPER',
      tenant: { id: '', slug: '', name: '', status: 'ACTIVE', allowManualAssign: false, allowPoolClaim: false, jastipFeePerItem: 0 },
    };
    next();
  } catch (error) {
    next(error);
  }
}

/** Middleware factory for /api/admin/* and /api/rejastiper/* */
export function requireMembership(role: 'ADMIN_JASTIPER' | 'RE_JASTIPER') {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const ctx = await loadStaff(req);
      if (ctx.membershipRole !== role) throw forbidden('Role tidak sesuai untuk route ini');
      (req as RequestContext).staff = ctx;
      next();
    } catch (error) {
      next(error);
    }
  };
}

function candidateHosts(req: Request): string[] {
  const header = (name: string): string | undefined => {
    const raw = req.headers[name];
    return Array.isArray(raw) ? raw[0] : raw;
  };
  const list = [
    header('x-forwarded-host'),
    header('x-tenant-host'),
    header('host'),
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => normalizeHostname(v));
  return [...new Set(list.filter(Boolean))];
}

async function findTenantForHost(host: string): Promise<StorefrontTenantContext | null> {
  if (!host) return null;
  const domain = await prisma.domain.findUnique({
    where: { hostname: host },
    include: { tenant: true },
  });
  if (domain && domain.status === 'ACTIVE' && domain.tenant.status === 'ACTIVE') {
    return toStorefrontTenant(domain.tenant, host);
  }
  const base = (process.env.PLATFORM_BASE_DOMAIN || 'localhost').toLowerCase();
  if (host.endsWith(`.${base}`)) {
    const slug = host.slice(0, -(base.length + 1)).split('.')[0];
    if (slug) {
      const tenant = await prisma.tenant.findUnique({ where: { slug } });
      if (tenant && tenant.status === 'ACTIVE') {
        const activeDomain = await prisma.domain.findFirst({
          where: { tenantId: tenant.id, status: 'ACTIVE', type: 'PLATFORM_SUBDOMAIN' },
        });
        if (activeDomain) return toStorefrontTenant(tenant, host);
      }
    }
  }
  return null;
}

function toStorefrontTenant(
  tenant: {
    id: string;
    slug: string;
    name: string;
    status: string;
    description: string | null;
    logoUrl: string | null;
    primaryColor: string | null;
    contactWhatsapp: string | null;
    jastipFeePerItem: number;
    allowManualAssign: boolean;
    allowPoolClaim: boolean;
    settings: unknown;
  },
  hostname: string
): StorefrontTenantContext {
  return {
    id: tenant.id,
    slug: tenant.slug,
    name: tenant.name,
    status: tenant.status,
    description: tenant.description,
    logoUrl: tenant.logoUrl,
    primaryColor: tenant.primaryColor,
    contactWhatsapp: tenant.contactWhatsapp,
    jastipFeePerItem: tenant.jastipFeePerItem,
    allowManualAssign: tenant.allowManualAssign,
    allowPoolClaim: tenant.allowPoolClaim,
    settings: tenant.settings,
    hostname,
  };
}

/** Middleware for /api/storefront/* — resolves tenant from host/domain. */
export async function resolveStorefrontTenant(req: Request, _res: Response, next: NextFunction): Promise<void> {
  try {
    let tenant: StorefrontTenantContext | null = null;
    const hosts = candidateHosts(req);
    const isProd = process.env.NODE_ENV === 'production';

    for (const host of hosts) {
      if (host === 'localhost' || host === '127.0.0.1') continue;
      tenant = await findTenantForHost(host);
      if (tenant) break;
    }

    if (!tenant && !isProd) {
      const queryTenant = typeof req.query.tenant === 'string' ? req.query.tenant : undefined;
      const slug = queryTenant?.toLowerCase();
      if (slug && /^[a-z0-9-]+$/.test(slug)) {
        const found = await prisma.tenant.findUnique({ where: { slug } });
        if (found && found.status === 'ACTIVE') {
          const activeDomain = await prisma.domain.findFirst({
            where: { tenantId: found.id, status: 'ACTIVE', type: 'PLATFORM_SUBDOMAIN' },
          });
          if (activeDomain) tenant = toStorefrontTenant(found, activeDomain.hostname);
        }
      }
    }

    if (!tenant) throw notFound('Tenant tidak ditemukan', 'TENANT_NOT_FOUND');
    (req as RequestContext).storefrontTenant = tenant;
    (req as RequestContext).storefrontHost = tenant.hostname;
    next();
  } catch (error) {
    next(error);
  }
}

export function activeCustomerSession(claims: CustomerClaims) {
  return {
    id: claims.customerId,
    tenantId: claims.tenantId,
    status: 'ACTIVE',
    loginSequence: { gte: claims.loginSequence },
    revokedThrough: { lt: claims.loginSequence },
  };
}

export async function optionalCustomer(req: Request): Promise<RequestContext['customer'] | undefined> {
  const token = bearerToken(req);
  if (!token) return undefined;
  try {
    const claims = await verifyCustomerToken(token, 'access');
    const ctxReq = req as RequestContext;
    const tenant = ctxReq.storefrontTenant;
    if (!tenant || claims.tenantId !== tenant.id) return undefined;
    const customer = await prisma.customer.findFirst({
      where: activeCustomerSession(claims),
      select: { id: true, tenantId: true, name: true, phone: true, email: true, status: true, createdAt: true },
    });
    if (!customer || customer.status !== 'ACTIVE') return undefined;
    return { claims, customer };
  } catch {
    return undefined;
  }
}

export async function requireCustomer(req: Request): Promise<NonNullable<RequestContext['customer']>> {
  const token = bearerToken(req);
  if (!token) throw unauthorized();
  let claims: CustomerClaims;
  try {
    claims = await verifyCustomerToken(token, 'access');
  } catch {
    throw unauthorized('Token customer tidak valid');
  }
  const tenant = (req as RequestContext).storefrontTenant;
  if (!tenant || claims.tenantId !== tenant.id) throw notFound('Data tidak ditemukan');
  const customer = await prisma.customer.findFirst({
    where: activeCustomerSession(claims),
    select: { id: true, tenantId: true, name: true, phone: true, email: true, status: true, createdAt: true },
  });
  if (!customer || customer.status !== 'ACTIVE') throw unauthorized('Akun customer tidak aktif');
  return { claims, customer };
}

export async function requireTracking(req: Request): Promise<{ claims: TrackingClaims; tenantId: string }> {
  const token = bearerToken(req);
  if (!token) throw unauthorized();
  let claims: TrackingClaims;
  try {
    claims = await verifyTrackingToken(token);
  } catch {
    throw unauthorized('Token tracking tidak valid');
  }
  const tenant = (req as RequestContext).storefrontTenant;
  if (!tenant || claims.tenantId !== tenant.id) throw notFound('Data tidak ditemukan');
  return { claims, tenantId: tenant.id };
}

export function assertFound<T>(value: T | null | undefined, message = 'Data tidak ditemukan'): T {
  if (value === null || value === undefined) throw new AppError(404, 'NOT_FOUND', message);
  return value;
}
