import { Router, type Router as RouterType } from 'express';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { hashPassword, normalizeEmail, normalizePhone, validateTenantSlug } from '@jastip/auth';
import { ORDER_STATUSES } from '@jastip/shared-types';
import { changeMembershipStatus, lockOrder, prisma } from '../lib/prisma';
import {
  asyncHandler,
  badRequest,
  conflict,
  notImplemented,
  notFound,
  ok,
  pageParams,
  parse,
  qStr,
} from '../lib/http';
import { requireSuperAdmin, type RequestContext } from '../lib/context';
import { serializeMembership, serializeStaffUser } from '../lib/serialize';

export const superAdminRouter: RouterType = Router();
superAdminRouter.use(requireSuperAdmin);

function baseDomain(): string {
  return (process.env.PLATFORM_BASE_DOMAIN || 'localhost').toLowerCase();
}

async function inTx<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(fn, { timeout: 15000 });
}

function mapTenantSummary(tenant: {
  id: string;
  name: string;
  slug: string;
  status: string;
  description: string | null;
  jastipFeePerItem: number;
  allowManualAssign: boolean;
  allowPoolClaim: boolean;
  createdAt: Date;
  updatedAt: Date;
  domains?: Array<{ id: string; hostname: string; type: string; isPrimary: boolean; status: string }>;
  _count?: { orders: number; memberships: number; tenantMenus: number };
}) {
  return {
    id: tenant.id,
    name: tenant.name,
    slug: tenant.slug,
    status: tenant.status,
    description: tenant.description,
    jastipFeePerItem: tenant.jastipFeePerItem,
    allowManualAssign: tenant.allowManualAssign,
    allowPoolClaim: tenant.allowPoolClaim,
    createdAt: tenant.createdAt,
    updatedAt: tenant.updatedAt,
    domains: tenant.domains,
    counts: tenant._count,
  };
}

// ============================================
// TENANTS & DOMAINS
// ============================================

superAdminRouter.get(
  '/tenants',
  asyncHandler(async (req, res) => {
    const query = (req as RequestContext).query;
    const { page, limit, skip } = pageParams(query);
    const search = qStr(query.search);
    const status = qStr(query.status);
    const where: Prisma.TenantWhereInput = {
      ...(status ? { status } : {}),
      ...(search
        ? { OR: [{ name: { contains: search } }, { slug: { contains: search } }] }
        : {}),
    };
    const [total, tenants] = await Promise.all([
      prisma.tenant.count({ where }),
      prisma.tenant.findMany({
        where,
        include: {
          domains: true,
          _count: { select: { orders: true, memberships: true, tenantMenus: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);
    ok(res, tenants.map(mapTenantSummary), 200, { page, limit, total });
  })
);

const createTenantSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().min(3).max(32),
  description: z.string().trim().max(2000).optional(),
});

superAdminRouter.post(
  '/tenants',
  asyncHandler(async (req, res) => {
    const staff = (req as RequestContext).staff;
    const body = parse(createTenantSchema, req.body);
    const slugError = validateTenantSlug(body.slug);
    if (slugError) throw badRequest(slugError, 'INVALID_SLUG');
    const existing = await prisma.tenant.findUnique({ where: { slug: body.slug } });
    if (existing) throw conflict('Slug tenant sudah dipakai', 'SLUG_TAKEN');
    const hostname = `${body.slug}.${baseDomain()}`;
    const existingDomain = await prisma.domain.findUnique({ where: { hostname } });
    if (existingDomain) throw conflict('Domain sudah dipakai', 'DOMAIN_TAKEN');

    const tenant = await inTx(async (tx) => {
      const created = await tx.tenant.create({
        data: {
          name: body.name,
          slug: body.slug,
          description: body.description ?? null,
          status: 'ONBOARDING',
          createdByUserId: staff?.user.id ?? null,
        },
      });
      await tx.domain.create({
        data: {
          tenantId: created.id,
          hostname,
          type: 'PLATFORM_SUBDOMAIN',
          isPrimary: true,
          status: 'PENDING',
        },
      });
      return tx.tenant.findUniqueOrThrow({
        where: { id: created.id },
        include: { domains: true, _count: { select: { orders: true, memberships: true, tenantMenus: true } } },
      });
    });
    ok(res, mapTenantSummary(tenant), 201);
  })
);

async function tenantDetail(id: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    include: {
      domains: { orderBy: { isPrimary: 'desc' } },
      memberships: {
        include: { user: { select: { id: true, name: true, email: true, phone: true, status: true } } },
        orderBy: { createdAt: 'asc' },
      },
      qrisAccounts: {
        select: { id: true, label: true, merchantName: true, isActive: true, createdAt: true, deactivatedAt: true },
        orderBy: { createdAt: 'desc' },
      },
      _count: { select: { orders: true, memberships: true, tenantMenus: true } },
    },
  });
  if (!tenant) throw notFound('Tenant tidak ditemukan');
  const orderGroups = await prisma.order.groupBy({
    by: ['status'],
    where: { tenantId: id },
    _count: { _all: true },
  });
  const byStatus: Record<string, number> = {};
  for (const status of ORDER_STATUSES) byStatus[status] = 0;
  for (const row of orderGroups) byStatus[row.status] = row._count._all;
  return {
    ...mapTenantSummary(tenant),
    memberships: tenant.memberships.map((m) => serializeMembership(m)),
    qrisAccounts: tenant.qrisAccounts,
    orderSummary: { total: tenant._count.orders, byStatus },
  };
}

superAdminRouter.get(
  '/tenants/:id',
  asyncHandler(async (req, res) => {
    ok(res, await tenantDetail((req as RequestContext).params.id));
  })
);

const patchTenantSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  slug: z.string().trim().toLowerCase().min(3).max(32).optional(),
});

superAdminRouter.patch(
  '/tenants/:id',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const body = parse(patchTenantSchema, req.body);
    const tenant = await prisma.tenant.findUnique({ where: { id }, include: { domains: true } });
    if (!tenant) throw notFound('Tenant tidak ditemukan');

    await inTx(async (tx) => {
      const data: Prisma.TenantUpdateInput = {};
      if (body.name !== undefined) data.name = body.name;
      if (body.description !== undefined) data.description = body.description;
      if (body.slug !== undefined && body.slug !== tenant.slug) {
        const slugError = validateTenantSlug(body.slug);
        if (slugError) throw badRequest(slugError, 'INVALID_SLUG');
        const taken = await tx.tenant.findUnique({ where: { slug: body.slug } });
        if (taken) throw conflict('Slug tenant sudah dipakai', 'SLUG_TAKEN');
        const newHostname = `${body.slug}.${baseDomain()}`;
        const primary = tenant.domains.find((d) => d.type === 'PLATFORM_SUBDOMAIN' && d.isPrimary);
        if (primary) {
          const domainTaken = await tx.domain.findUnique({ where: { hostname: newHostname } });
          if (domainTaken && domainTaken.tenantId !== tenant.id) {
            throw conflict('Domain sudah dipakai', 'DOMAIN_TAKEN');
          }
          await tx.domain.update({
            where: { id: primary.id },
            data: { hostname: newHostname },
          });
        } else {
          await tx.domain.create({
            data: {
              tenantId: tenant.id,
              hostname: newHostname,
              type: 'PLATFORM_SUBDOMAIN',
              isPrimary: true,
              status: tenant.status === 'ACTIVE' ? 'ACTIVE' : 'PENDING',
            },
          });
        }
        data.slug = body.slug;
      }
      if (Object.keys(data).length > 0) {
        await tx.tenant.update({ where: { id: tenant.id }, data });
      }
    });
    ok(res, await tenantDetail(id));
  })
);

superAdminRouter.post(
  '/tenants/:id/activate',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const tenant = await prisma.tenant.findUnique({ where: { id }, include: { domains: true } });
    if (!tenant) throw notFound('Tenant tidak ditemukan');
    await inTx(async (tx) => {
      await tx.tenant.update({ where: { id }, data: { status: 'ACTIVE' } });
      const primary = tenant.domains.find((d) => d.type === 'PLATFORM_SUBDOMAIN' && d.isPrimary);
      if (primary) {
        await tx.domain.update({
          where: { id: primary.id },
          data: { status: 'ACTIVE', verifiedAt: new Date() },
        });
      } else {
        await tx.domain.create({
          data: {
            tenantId: id,
            hostname: `${tenant.slug}.${baseDomain()}`,
            type: 'PLATFORM_SUBDOMAIN',
            isPrimary: true,
            status: 'ACTIVE',
            verifiedAt: new Date(),
          },
        });
      }
    });
    ok(res, await tenantDetail(id));
  })
);

superAdminRouter.post(
  '/tenants/:id/suspend',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw notFound('Tenant tidak ditemukan');
    await inTx(async (tx) => {
      await tx.tenant.update({ where: { id }, data: { status: 'SUSPENDED' } });
      await tx.domain.updateMany({ where: { tenantId: id }, data: { status: 'DISABLED' } });
    });
    ok(res, await tenantDetail(id));
  })
);

superAdminRouter.get(
  '/tenants/:id/domains',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw notFound('Tenant tidak ditemukan');
    const domains = await prisma.domain.findMany({ where: { tenantId: id }, orderBy: { isPrimary: 'desc' } });
    ok(res, domains);
  })
);

superAdminRouter.post(
  '/tenants/:id/domains',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw notFound('Tenant tidak ditemukan');
    throw notImplemented('Custom domain belum tersedia di MVP', 'CUSTOM_DOMAIN_NOT_AVAILABLE');
  })
);

superAdminRouter.get(
  '/domains',
  asyncHandler(async (_req, res) => {
    const domains = await prisma.domain.findMany({
      include: { tenant: { select: { id: true, name: true, slug: true, status: true } } },
      orderBy: [{ tenant: { name: 'asc' } }, { isPrimary: 'desc' }],
    });
    ok(res, domains);
  })
);

// ============================================
// TENANT MEMBERSHIPS (Super Admin)
// ============================================

superAdminRouter.get(
  '/tenants/:id/members',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw notFound('Tenant tidak ditemukan');
    const memberships = await prisma.tenantMembership.findMany({
      where: { tenantId: id },
      include: { user: { select: { id: true, name: true, email: true, phone: true, status: true } } },
      orderBy: { createdAt: 'asc' },
    });
    ok(res, memberships.map((m) => serializeMembership(m)));
  })
);

superAdminRouter.post(
  '/tenants/:id/members',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const body = parse(
      z.object({
        userId: z.string().min(1),
        role: z.enum(['ADMIN_JASTIPER', 'RE_JASTIPER']),
      }),
      req.body
    );
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw notFound('Tenant tidak ditemukan');
    const user = await prisma.user.findUnique({ where: { id: body.userId } });
    if (!user) throw notFound('User tidak ditemukan');
    if (user.platformRole === 'SUPER_ADMIN') {
      throw conflict('Super Admin tidak dapat dijadikan anggota tenant');
    }
    const existing = await prisma.tenantMembership.findUnique({
      where: { tenantId_userId: { tenantId: id, userId: body.userId } },
    });
    if (existing) throw conflict('User sudah menjadi anggota tenant ini');
    if (body.role === 'ADMIN_JASTIPER') {
      const activeAdmin = await prisma.tenantMembership.count({
        where: { tenantId: id, role: 'ADMIN_JASTIPER', status: 'ACTIVE' },
      });
      if (activeAdmin > 0) {
        throw conflict('Tenant sudah memiliki Admin Jastiper aktif', 'ADMIN_ALREADY_EXISTS');
      }
    }
    const membership = await prisma.tenantMembership.create({
      data: {
        tenantId: id,
        userId: body.userId,
        role: body.role,
        status: 'ACTIVE',
        createdByUserId: (req as RequestContext).staff?.user.id ?? null,
      },
      include: { user: { select: { id: true, name: true, email: true, phone: true, status: true } } },
    });
    ok(res, serializeMembership(membership), 201);
  })
);

superAdminRouter.patch(
  '/tenants/:id/members/:membershipId',
  asyncHandler(async (req, res) => {
    const { id, membershipId } = (req as RequestContext).params;
    const body = parse(z.object({ status: z.enum(['ACTIVE', 'SUSPENDED', 'REMOVED']) }), req.body);
    const updated = await changeMembershipStatus({ id: membershipId, tenantId: id }, body.status);
    ok(res, serializeMembership(updated));
  })
);

// ============================================
// STORES (GLOBAL)
// ============================================

superAdminRouter.get(
  '/stores',
  asyncHandler(async (_req, res) => {
    const stores = await prisma.store.findMany({
      include: { _count: { select: { menus: true } } },
      orderBy: { name: 'asc' },
    });
    ok(res, stores);
  })
);

const storeSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Slug tidak valid').min(2).max(60),
  description: z.string().trim().max(2000).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  imageUrl: z.string().trim().max(500).nullable().optional(),
});

superAdminRouter.post(
  '/stores',
  asyncHandler(async (req, res) => {
    const body = parse(storeSchema, req.body);
    const existing = await prisma.store.findUnique({ where: { slug: body.slug } });
    if (existing) throw conflict('Slug toko sudah dipakai', 'SLUG_TAKEN');
    const store = await prisma.store.create({
      data: {
        name: body.name,
        slug: body.slug,
        description: body.description ?? null,
        address: body.address ?? null,
        imageUrl: body.imageUrl ?? null,
        createdByUserId: (req as RequestContext).staff?.user.id ?? null,
      },
    });
    ok(res, store, 201);
  })
);

superAdminRouter.patch(
  '/stores/:id',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const body = parse(storeSchema.partial().extend({ isActive: z.boolean().optional() }), req.body);
    const store = await prisma.store.findUnique({ where: { id } });
    if (!store) throw notFound('Toko tidak ditemukan');
    if (body.slug && body.slug !== store.slug) {
      const taken = await prisma.store.findUnique({ where: { slug: body.slug } });
      if (taken) throw conflict('Slug toko sudah dipakai', 'SLUG_TAKEN');
    }
    const updated = await prisma.store.update({ where: { id: store.id }, data: body });
    ok(res, updated);
  })
);

superAdminRouter.delete(
  '/stores/:id',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const store = await prisma.store.findUnique({ where: { id } });
    if (!store) throw notFound('Toko tidak ditemukan');
    await prisma.store.update({ where: { id: store.id }, data: { isActive: false } });
    ok(res, { deactivated: true });
  })
);

// ============================================
// GLOBAL MENUS
// ============================================

superAdminRouter.get(
  '/menus',
  asyncHandler(async (req, res) => {
    const query = (req as RequestContext).query;
    const search = qStr(query.search);
    const storeId = qStr(query.storeId);
    const menus = await prisma.menu.findMany({
      where: {
        scope: 'GLOBAL',
        ...(storeId ? { storeId } : {}),
        ...(search ? { name: { contains: search } } : {}),
      },
      include: { store: { select: { id: true, name: true, slug: true, isActive: true } } },
      orderBy: [{ storeId: 'asc' }, { name: 'asc' }],
    });
    ok(res, menus);
  })
);

const globalMenuSchema = z.object({
  storeId: z.string().min(1),
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).nullable().optional(),
  category: z.string().trim().max(80).nullable().optional(),
  price: z.number().int().min(0).max(100_000_000),
  imageUrl: z.string().trim().max(500).nullable().optional(),
});

superAdminRouter.post(
  '/menus',
  asyncHandler(async (req, res) => {
    const body = parse(globalMenuSchema, req.body);
    const store = await prisma.store.findUnique({ where: { id: body.storeId } });
    if (!store || !store.isActive) throw badRequest('Toko wajib Toko global yang aktif');
    const menu = await prisma.menu.create({
      data: {
        scope: 'GLOBAL',
        storeId: body.storeId,
        name: body.name,
        description: body.description ?? null,
        category: body.category ?? null,
        price: body.price,
        imageUrl: body.imageUrl ?? null,
        createdByUserId: (req as RequestContext).staff?.user.id ?? null,
      },
      include: { store: { select: { id: true, name: true, slug: true } } },
    });
    ok(res, menu, 201);
  })
);

superAdminRouter.patch(
  '/menus/:id',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const body = parse(globalMenuSchema.partial().extend({ isActive: z.boolean().optional() }), req.body);
    const menu = await prisma.menu.findFirst({ where: { id, scope: 'GLOBAL' } });
    if (!menu) throw notFound('Menu global tidak ditemukan');
    if (body.storeId) {
      const store = await prisma.store.findUnique({ where: { id: body.storeId } });
      if (!store || !store.isActive) throw badRequest('Toko wajib Toko global yang aktif');
    }
    const updated = await prisma.menu.update({ where: { id: menu.id }, data: body });
    ok(res, updated);
  })
);

superAdminRouter.delete(
  '/menus/:id',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const menu = await prisma.menu.findFirst({ where: { id, scope: 'GLOBAL' } });
    if (!menu) throw notFound('Menu global tidak ditemukan');
    await prisma.menu.update({ where: { id: menu.id }, data: { isActive: false } });
    ok(res, { deactivated: true });
  })
);

// ============================================
// STAFF USERS
// ============================================

superAdminRouter.get(
  '/users',
  asyncHandler(async (req, res) => {
    const query = (req as RequestContext).query;
    const { page, limit, skip } = pageParams(query);
    const search = qStr(query.search);
    const status = qStr(query.status);
    const where: Prisma.UserWhereInput = {
      ...(status ? { status } : {}),
      ...(search
        ? {
            OR: [
              { name: { contains: search } },
              { email: { contains: search } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };
    const [total, users] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        include: { _count: { select: { memberships: true } } },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);
    ok(
      res,
      users.map((u) => ({ ...serializeStaffUser(u), membershipCount: u._count.memberships })),
      200,
      { page, limit, total }
    );
  })
);

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(128),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(30).optional(),
  platformRole: z.enum(['SUPER_ADMIN', 'MEMBER']).optional(),
});

superAdminRouter.post(
  '/users',
  asyncHandler(async (req, res) => {
    const body = parse(createUserSchema, req.body);
    const email = normalizeEmail(body.email);
    if (!email) throw badRequest('Email tidak valid');
    let phone: string | null = null;
    if (body.phone) {
      phone = normalizePhone(body.phone);
      if (!phone) throw badRequest('Nomor HP tidak valid');
    }
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw conflict('Email sudah terdaftar', 'EMAIL_TAKEN');
    const passwordHash = await hashPassword(body.password);
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name: body.name,
        phone,
        platformRole: body.platformRole ?? 'MEMBER',
      },
    });
    ok(res, serializeStaffUser(user), 201);
  })
);

superAdminRouter.get(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        memberships: {
          include: { tenant: { select: { id: true, name: true, slug: true, status: true } } },
          orderBy: { createdAt: 'asc' },
        },
      },
    });
    if (!user) throw notFound('User tidak ditemukan');
    ok(res, {
      ...serializeStaffUser(user),
      memberships: user.memberships.map((m) => serializeMembership(m)),
    });
  })
);

superAdminRouter.patch(
  '/users/:id',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const body = parse(
      z.object({
        name: z.string().trim().min(2).max(120).optional(),
        phone: z.string().trim().max(30).nullable().optional(),
        status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
        platformRole: z.enum(['SUPER_ADMIN', 'MEMBER']).optional(),
        emergency: z.boolean().optional(),
      }),
      req.body
    );
    if (body.emergency && body.status !== 'SUSPENDED') throw badRequest('Pencabutan darurat memerlukan status SUSPENDED');
    const phone = body.phone ? normalizePhone(body.phone) : null;
    if (body.phone && !phone) throw badRequest('Nomor HP tidak valid');
    const updated = await inTx(async (tx) => {
      const user = await tx.user.update({
        where: { id },
        data: {
          name: body.name, phone: body.phone === undefined ? undefined : phone,
          status: body.status, platformRole: body.platformRole,
        },
      });
      if (body.platformRole === 'SUPER_ADMIN' && user.status === 'ACTIVE') {
        const member = await tx.tenantMembership.findFirst({ where: { userId: id, status: 'ACTIVE' } });
        if (member) throw conflict('Nonaktifkan membership sebelum mengubah role platform');
      }
      if (body.status === 'SUSPENDED' || body.platformRole === 'MEMBER') {
        const activeSupers = await tx.user.count({ where: { platformRole: 'SUPER_ADMIN', status: 'ACTIVE' } });
        if (!activeSupers) throw conflict('Minimal harus ada satu Super Admin aktif', 'LAST_SUPER_ADMIN');
      }
      if (body.status !== 'SUSPENDED') return user;
      const assignments = await tx.assignment.findMany({
        where: { assigneeUserId: id, status: 'ACTIVE' },
        select: { id: true, tenantId: true, orderId: true }, orderBy: { orderId: 'asc' },
      });
      if (assignments.length && !body.emergency) {
        throw conflict('Akun masih punya penugasan aktif. Selesaikan penugasan atau gunakan pencabutan darurat.', 'ACTIVE_ASSIGNMENTS');
      }
      for (const item of assignments) {
        await lockOrder(tx, item.tenantId, item.orderId);
        const released = await tx.assignment.updateMany({
          where: { id: item.id, tenantId: item.tenantId, status: 'ACTIVE' },
          data: { status: 'RELEASED', releasedAt: new Date(), releaseReason: 'ACCOUNT_SUSPENDED' },
        });
        if (!released.count) continue;
        const order = await tx.order.findUniqueOrThrow({ where: { id: item.orderId, tenantId: item.tenantId } });
        await tx.orderStatusHistory.create({ data: {
          tenantId: item.tenantId, orderId: item.orderId, fromStatus: order.status, toStatus: order.status,
          actorRole: 'SYSTEM', actorUserId: (req as RequestContext).staff!.user.id,
          note: 'Penugasan dilepas karena akun pelaksana dinonaktifkan.',
        } });
      }
      return user;
    });
    ok(res, serializeStaffUser(updated));
  })
);

// ============================================
// MONITORING (READ-ONLY)
// ============================================

superAdminRouter.get(
  '/monitoring/summary',
  asyncHandler(async (_req, res) => {
    const [activeTenants, suspendedTenants, stores, globalMenus, orderGroups, recentOrders] = await Promise.all([
      prisma.tenant.count({ where: { status: 'ACTIVE' } }),
      prisma.tenant.count({ where: { status: 'SUSPENDED' } }),
      prisma.store.count({ where: { isActive: true } }),
      prisma.menu.count({ where: { scope: 'GLOBAL', isActive: true } }),
      prisma.order.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.order.findMany({
        include: { tenant: { select: { id: true, name: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
        take: 10,
      }),
    ]);
    const byStatus: Record<string, number> = {};
    for (const status of ORDER_STATUSES) byStatus[status] = 0;
    for (const row of orderGroups) byStatus[row.status] = row._count._all;
    ok(res, {
      tenants: { active: activeTenants, suspended: suspendedTenants },
      stores,
      globalMenus,
      ordersByStatus: byStatus,
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        tenant: o.tenant,
        status: o.status,
        grandTotal: o.grandTotal,
        createdAt: o.createdAt,
      })),
    });
  })
);

superAdminRouter.get(
  '/monitoring/orders',
  asyncHandler(async (req, res) => {
    const query = (req as RequestContext).query;
    const { page, limit, skip } = pageParams(query);
    const tenantId = qStr(query.tenantId);
    const status = qStr(query.status);
    const search = qStr(query.search);
    const from = qStr(query.from);
    const to = qStr(query.to);
    if (status && !(ORDER_STATUSES as readonly string[]).includes(status)) {
      throw badRequest('Status order tidak valid');
    }
    const createdAt: { gte?: Date; lte?: Date } = {};
    if (from) {
      const d = new Date(from);
      if (Number.isNaN(d.getTime())) throw badRequest('Tanggal from tidak valid');
      createdAt.gte = d;
    }
    if (to) {
      const d = new Date(to);
      if (Number.isNaN(d.getTime())) throw badRequest('Tanggal to tidak valid');
      createdAt.lte = d;
    }
    const where: Prisma.OrderWhereInput = {
      ...(tenantId ? { tenantId } : {}),
      ...(status ? { status } : {}),
      ...(Object.keys(createdAt).length ? { createdAt } : {}),
      ...(search
        ? {
            OR: [
              { orderNumber: { contains: search } },
              { customerName: { contains: search } },
              { customerPhone: { contains: search } },
            ],
          }
        : {}),
    };
    const [total, orders] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: {
          tenant: { select: { id: true, name: true, slug: true } },
          resiTracking: { select: { resiNumber: true } },
          receipt: { select: { receiptNumber: true } },
          _count: { select: { items: true, payments: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);
    ok(
      res,
      orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        tenant: o.tenant,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        status: o.status,
        subtotal: o.subtotal,
        jastipTotal: o.jastipTotal,
        grandTotal: o.grandTotal,
        createdAt: o.createdAt,
        itemCount: o._count.items,
        paymentAttempts: o._count.payments,
        resiNumber: o.resiTracking?.resiNumber ?? null,
        receiptNumber: o.receipt?.receiptNumber ?? null,
      })),
      200,
      { page, limit, total }
    );
  })
);

superAdminRouter.get(
  '/monitoring/orders/:id',
  asyncHandler(async (req, res) => {
    const { id } = (req as RequestContext).params;
    const order = await prisma.order.findUnique({
      where: { id },
      include: {
        tenant: { select: { id: true, name: true, slug: true } },
        items: true,
        payments: {
          select: {
            id: true,
            amount: true,
            method: true,
            status: true,
            senderName: true,
            submittedAt: true,
            verifiedAt: true,
            rejectedAt: true,
            rejectionReason: true,
          },
          orderBy: { submittedAt: 'desc' },
        },
        receipt: { select: { receiptNumber: true, generatedAt: true, fileName: true, mimeType: true } },
        resiTracking: { select: { resiNumber: true, createdAt: true } },
        statusHistory: {
          select: { fromStatus: true, toStatus: true, actorRole: true, note: true, createdAt: true },
          orderBy: { createdAt: 'asc' },
        },
        assignments: {
          select: {
            id: true,
            source: true,
            status: true,
            assignedAt: true,
            releasedAt: true,
            assigneeUser: { select: { id: true, name: true } },
          },
          orderBy: { assignedAt: 'desc' },
        },
      },
    });
    if (!order) throw notFound('Order tidak ditemukan');
    ok(res, {
      id: order.id,
      orderNumber: order.orderNumber,
      tenant: order.tenant,
      customer: { name: order.customerName, phone: order.customerPhone, note: order.customerNote },
      status: order.status,
      subtotal: order.subtotal,
      jastipTotal: order.jastipTotal,
      grandTotal: order.grandTotal,
      failureReason: order.failureReason,
      createdAt: order.createdAt,
      items: order.items,
      payments: order.payments,
      receipt: order.receipt,
      resi: order.resiTracking,
      timeline: order.statusHistory,
      assignments: order.assignments,
      // File bukti bayar dan bukti pembelian tidak diekspos dalam monitoring.
    });
  })
);
