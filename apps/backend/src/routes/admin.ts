import { Router, type Router as RouterType } from 'express';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { hashPassword, normalizeEmail, normalizePhone } from '@jastip/auth';
import { ORDER_STATUSES } from '@jastip/shared-types';
import { lockOrder, prisma } from '../lib/prisma';
import {
  AppError,
  asyncHandler,
  badRequest,
  conflict,
  forbidden,
  notFound,
  ok,
  pageParams,
  parse,
  qStr,
} from '../lib/http';
import { requireMembership, type RequestContext, type StaffContext } from '../lib/context';
import {
  assertAllowedImage,
  extractSingleFile,
  parseUpload,
  readPrivateFile,
  savePrivateFile,
  savePublicFile,
} from '../lib/upload';
import { toJsonField } from '../lib/json';
import { formatWib, renderReceiptPng, type ReceiptData } from '../lib/receipt';
import {
  loadOrderDetail,
  mapOrderSummary,
  orderDetailInclude,
  orderListInclude,
  serializeMembership,
  serializeOrderDetail,
} from '../lib/serialize';
import { sha256Hex } from '../lib/serialize';

export const adminRouter: RouterType = Router();
adminRouter.use(requireMembership('ADMIN_JASTIPER'));

function staffOf(req: RequestContext): StaffContext {
  if (!req.staff) throw forbidden();
  return req.staff;
}

function makeNumber(prefix: string): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `${prefix}-${date}-${randomBytes(3).toString('hex').toUpperCase()}`;
}

async function inTx<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(fn, { timeout: 15000 });
}

async function addHistory(
  tx: Prisma.TransactionClient,
  data: {
    tenantId: string;
    orderId: string;
    fromStatus: string | null;
    toStatus: string;
    actorRole: string;
    actorUserId?: string | null;
    note?: string | null;
    metadata?: Record<string, unknown>;
  }
) {
  await tx.orderStatusHistory.create({
    data: {
      tenantId: data.tenantId,
      orderId: data.orderId,
      fromStatus: data.fromStatus,
      toStatus: data.toStatus,
      actorRole: data.actorRole,
      actorUserId: data.actorUserId ?? null,
      note: data.note ?? null,
      metadata: data.metadata ? toJsonField(data.metadata) : undefined,
    },
  });
}

adminRouter.post(
  '/uploads/image',
  asyncHandler(async (req, res) => {
    const parsed = await parseUpload(req as RequestContext);
    const upload = extractSingleFile(parsed, 'image') || extractSingleFile(parsed, 'file');
    const { file, ext } = assertAllowedImage(upload, { label: 'Gambar' });
    const saved = await savePublicFile(file.data, 'tenant', ext);
    ok(res, { url: saved.url, fileName: file.fileName, sizeBytes: file.data.length }, 201);
  })
);

// ============================================
// TENANT PROFILE & SETTINGS
// ============================================

adminRouter.get(
  '/tenant',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const tenant = await prisma.tenant.findUnique({
      where: { id: staff.tenantId },
      include: {
        domains: { orderBy: { isPrimary: 'desc' } },
        _count: { select: { orders: true, tenantMenus: true, memberships: true } },
      },
    });
    if (!tenant) throw notFound();
    ok(res, {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      status: tenant.status,
      description: tenant.description,
      logoUrl: tenant.logoUrl,
      primaryColor: tenant.primaryColor,
      contactWhatsapp: tenant.contactWhatsapp,
      jastipFeePerItem: tenant.jastipFeePerItem,
      allowManualAssign: tenant.allowManualAssign,
      allowPoolClaim: tenant.allowPoolClaim,
      settings: tenant.settings,
      domains: tenant.domains.map((d) => ({
        id: d.id,
        hostname: d.hostname,
        type: d.type,
        isPrimary: d.isPrimary,
        status: d.status,
      })),
      counts: tenant._count,
    });
  })
);

const updateTenantSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(2000).nullable().optional(),
  logoUrl: z.string().trim().max(500).nullable().optional(),
  primaryColor: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/, 'Warna harus format hex #RRGGBB')
    .nullable()
    .optional(),
  contactWhatsapp: z.string().trim().max(30).nullable().optional(),
  jastipFeePerItem: z.number().int().min(0).max(10_000_000).optional(),
  allowManualAssign: z.boolean().optional(),
  allowPoolClaim: z.boolean().optional(),
});

adminRouter.patch(
  '/tenant',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const body = parse(updateTenantSchema, req.body);
    if (body.contactWhatsapp) {
      const normalized = normalizePhone(body.contactWhatsapp);
      if (normalized) body.contactWhatsapp = normalized;
    }
    const tenant = await prisma.tenant.update({ where: { id: staff.tenantId }, data: body });
    ok(res, {
      id: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      status: tenant.status,
      description: tenant.description,
      logoUrl: tenant.logoUrl,
      primaryColor: tenant.primaryColor,
      contactWhatsapp: tenant.contactWhatsapp,
      jastipFeePerItem: tenant.jastipFeePerItem,
      allowManualAssign: tenant.allowManualAssign,
      allowPoolClaim: tenant.allowPoolClaim,
    });
  })
);

// ============================================
// MEMBERS / RE-JASTIPERS
// ============================================

adminRouter.get(
  '/members',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const roleFilter = qStr((req as RequestContext).query.role);
    const memberships = await prisma.tenantMembership.findMany({
      where: { tenantId: staff.tenantId, ...(roleFilter ? { role: roleFilter } : {}) },
      include: {
        user: { select: { id: true, name: true, email: true, phone: true } },
      },
      orderBy: { createdAt: 'asc' },
    });
    const activeAssignments = await prisma.assignment.groupBy({
      by: ['assigneeUserId'],
      where: { tenantId: staff.tenantId, status: 'ACTIVE' },
      _count: { _all: true },
    });
    const counts = new Map(activeAssignments.map((row) => [row.assigneeUserId, row._count._all]));
    ok(
      res,
      memberships.map((m) => ({
        ...serializeMembership(m),
        activeAssignmentCount: counts.get(m.userId) ?? 0,
      }))
    );
  })
);

const addRejastiperSchema = z.object({
  email: z.string().email(),
  name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().max(30).optional(),
  password: z.string().min(6).max(128).optional(),
});

adminRouter.post(
  '/rejastipers',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const body = parse(addRejastiperSchema, req.body);
    const email = normalizeEmail(body.email);
    if (!email) throw badRequest('Email tidak valid');

    let phone: string | null = null;
    if (body.phone) {
      phone = normalizePhone(body.phone);
      if (!phone) throw badRequest('Nomor HP tidak valid');
    }

    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true, platformRole: true } });
    if (existing) {
      if (existing.platformRole === 'SUPER_ADMIN') {
        throw conflict('Email milik Super Admin tidak dapat ditambahkan sebagai Re-Jastiper');
      }
      const existingMembership = await prisma.tenantMembership.findUnique({
        where: { tenantId_userId: { tenantId: staff.tenantId, userId: existing.id } },
      });
      if (existingMembership) throw conflict('User sudah menjadi anggota tenant ini');
      const membership = await prisma.tenantMembership.create({
        data: {
          tenantId: staff.tenantId,
          userId: existing.id,
          role: 'RE_JASTIPER',
          status: 'ACTIVE',
          createdByUserId: staff.user.id,
        },
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
        },
      });
      ok(res, serializeMembership(membership), 201);
      return;
    }

    if (!body.name || body.name.trim().length < 2) throw badRequest('Nama wajib untuk akun baru');
    if (!body.password || body.password.length < 6) throw badRequest('Password awal minimal 6 karakter');

    const passwordHash = await hashPassword(body.password);
    const created = await inTx(async (tx) => {
      const user = await tx.user.create({
        data: { email, name: body.name!.trim(), phone, passwordHash, platformRole: 'MEMBER' },
      });
      const membership = await tx.tenantMembership.create({
        data: {
          tenantId: staff.tenantId,
          userId: user.id,
          role: 'RE_JASTIPER',
          status: 'ACTIVE',
          createdByUserId: staff.user.id,
        },
      });
      return { user, membership };
    });
    ok(res, serializeMembership({ ...created.membership, user: created.user }), 201);
  })
);

const patchMemberSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'REMOVED']),
});

adminRouter.patch(
  '/members/:membershipId',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const body = parse(patchMemberSchema, req.body);
    const { membershipId } = (req as RequestContext).params;
    const membership = await prisma.tenantMembership.findFirst({
      where: { id: membershipId, tenantId: staff.tenantId, role: 'RE_JASTIPER' },
    });
    if (!membership) throw notFound('Membership Re-Jastiper tidak ditemukan');
    if (body.status !== 'ACTIVE') {
      const activeAssignments = await prisma.assignment.count({
        where: { tenantId: staff.tenantId, assigneeUserId: membership.userId, status: 'ACTIVE' },
      });
      if (activeAssignments > 0) {
        throw conflict('Re-Jastiper masih memiliki assignment aktif', 'ACTIVE_ASSIGNMENTS');
      }
    }
    const updated = await prisma.tenantMembership.update({
      where: { id: membership.id },
      data: {
        status: body.status,
        removedAt: body.status === 'REMOVED' ? new Date() : null,
      },
      include: { user: { select: { id: true, name: true, email: true, phone: true } } },
    });
    ok(res, serializeMembership(updated));
  })
);

// ============================================
// DASHBOARD SUMMARY
// ============================================

adminRouter.get(
  '/dashboard/summary',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [statusGroups, activeQris, menuCount, submittedPayments, todayCompleted, ordersToday] =
      await Promise.all([
        prisma.order.groupBy({
          by: ['status'],
          where: { tenantId: staff.tenantId },
          _count: { _all: true },
        }),
        prisma.qrisAccount.count({ where: { tenantId: staff.tenantId, isActive: true } }),
        prisma.tenantMenu.count({ where: { tenantId: staff.tenantId, isAvailable: true } }),
        prisma.payment.count({
          where: { tenantId: staff.tenantId, status: 'SUBMITTED', order: { status: 'WAITING_PAYMENT' } },
        }),
        prisma.order.count({
          where: { tenantId: staff.tenantId, status: 'COMPLETED', completedAt: { gte: todayStart } },
        }),
        prisma.order.count({ where: { tenantId: staff.tenantId, createdAt: { gte: todayStart } } }),
      ]);

    const byStatus: Record<string, number> = {};
    for (const status of ORDER_STATUSES) byStatus[status] = 0;
    for (const row of statusGroups) byStatus[row.status] = row._count._all;

    ok(res, {
      tenant: {
        id: staff.tenant.id,
        name: staff.tenant.name,
        slug: staff.tenant.slug,
        jastipFeePerItem: staff.tenant.jastipFeePerItem,
      },
      byStatus,
      counts: {
        waitingPayment: byStatus.WAITING_PAYMENT ?? 0,
        submittedPayments,
        paymentVerified: byStatus.PAYMENT_VERIFIED ?? 0,
        readyToProcess: byStatus.READY_TO_PROCESS ?? 0,
        inProcess: byStatus.IN_PROCESS ?? 0,
        proofUploaded: byStatus.PURCHASE_PROOF_UPLOADED ?? 0,
        completedToday: todayCompleted,
        ordersToday,
      },
      qrisActiveCount: activeQris,
      menuCount,
    });
  })
);

// ============================================
// QRIS ACCOUNTS
// ============================================

adminRouter.get(
  '/qris-accounts',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const accounts = await prisma.qrisAccount.findMany({
      where: { tenantId: staff.tenantId },
      orderBy: [{ isActive: 'desc' }, { createdAt: 'desc' }],
    });
    ok(
      res,
      accounts.map((a) => ({
        id: a.id,
        label: a.label,
        merchantName: a.merchantName,
        qrisImageUrl: a.qrisImageUrl,
        qrisPayload: a.qrisPayload,
        isActive: a.isActive,
        deactivatedAt: a.deactivatedAt,
        createdAt: a.createdAt,
        updatedAt: a.updatedAt,
      }))
    );
  })
);

adminRouter.post(
  '/qris-accounts',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const parsed = await parseUpload(req as RequestContext);
    const label = (parsed.fields.label || '').trim();
    const merchantName = (parsed.fields.merchantName || '').trim() || null;
    if (label.length < 2) throw badRequest('Label QRIS wajib diisi');
    const file = extractSingleFile(parsed, 'qris');
    const { file: validFile, ext } = assertAllowedImage(file, { label: 'Gambar QRIS' });
    if (validFile.data.length === 0) throw badRequest('Gambar QRIS wajib diunggah');
    const saved = await savePublicFile(validFile.data, 'qris', ext);

    const account = await inTx(async (tx) => {
      await tx.qrisAccount.updateMany({
        where: { tenantId: staff.tenantId, isActive: true },
        data: { isActive: false, deactivatedAt: new Date() },
      });
      return tx.qrisAccount.create({
        data: {
          tenantId: staff.tenantId,
          label,
          merchantName,
          qrisImageUrl: saved.url,
          isActive: true,
          createdByUserId: staff.user.id,
        },
      });
    });
    ok(res, account, 201);
  })
);

adminRouter.post(
  '/qris-accounts/:id/activate',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const target = await prisma.qrisAccount.findFirst({ where: { id, tenantId: staff.tenantId } });
    if (!target) throw notFound('QRIS tidak ditemukan');
    const account = await inTx(async (tx) => {
      await tx.qrisAccount.updateMany({
        where: { tenantId: staff.tenantId, isActive: true, id: { not: target.id } },
        data: { isActive: false, deactivatedAt: new Date() },
      });
      return tx.qrisAccount.update({
        where: { id: target.id },
        data: { isActive: true, deactivatedAt: null },
      });
    });
    ok(res, account);
  })
);

// ============================================
// CATALOG: GLOBAL MENUS, ETALASE, CUSTOM MENUS
// ============================================

adminRouter.get(
  '/global-menus',
  asyncHandler(async (req, res) => {
    const query = (req as RequestContext).query;
    const search = qStr(query.search);
    const storeId = qStr(query.storeId);
    const menus = await prisma.menu.findMany({
      where: {
        scope: 'GLOBAL',
        isActive: true,
        ...(storeId ? { storeId } : {}),
        ...(search ? { name: { contains: search } } : {}),
      },
      include: { store: { select: { id: true, name: true, slug: true, isActive: true } } },
      orderBy: { name: 'asc' },
    });
    ok(
      res,
      menus
        .filter((m) => !m.store || m.store.isActive)
        .map((m) => ({
          id: m.id,
          scope: m.scope,
          storeId: m.storeId,
          store: m.store,
          name: m.name,
          description: m.description,
          category: m.category,
          price: m.price,
          imageUrl: m.imageUrl,
          isActive: m.isActive,
        }))
    );
  })
);

adminRouter.get(
  '/tenant-menus',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const rows = await prisma.tenantMenu.findMany({
      where: { tenantId: staff.tenantId },
      include: {
        menu: {
          include: {
            store: { select: { id: true, name: true, slug: true, isActive: true } },
          },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    ok(
      res,
      rows.map((row) => ({
        id: row.id,
        menuId: row.menuId,
        isAvailable: row.isAvailable,
        sortOrder: row.sortOrder,
        menu: {
          id: row.menu.id,
          scope: row.menu.scope,
          tenantId: row.menu.tenantId,
          storeId: row.menu.storeId,
          store: row.menu.store,
          name: row.menu.name,
          description: row.menu.description,
          category: row.menu.category,
          price: row.menu.price,
          imageUrl: row.menu.imageUrl,
          isActive: row.menu.isActive,
        },
        jastipFeePerItem: staff.tenant.jastipFeePerItem,
      }))
    );
  })
);

adminRouter.post(
  '/tenant-menus',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const body = parse(
      z.object({
        menuId: z.string().min(1),
        isAvailable: z.boolean().optional(),
        sortOrder: z.number().int().min(0).optional(),
      }),
      req.body
    );
    const menu = await prisma.menu.findUnique({ where: { id: body.menuId } });
    if (!menu || !menu.isActive) throw notFound('Menu tidak ditemukan');
    const allowed =
      menu.scope === 'GLOBAL' || (menu.scope === 'TENANT_CUSTOM' && menu.tenantId === staff.tenantId);
    if (!allowed) throw notFound('Menu tidak ditemukan');
    if (menu.scope === 'GLOBAL' && menu.storeId) {
      const store = await prisma.store.findUnique({ where: { id: menu.storeId } });
      if (!store || !store.isActive) throw badRequest('Toko menu global tidak aktif');
    }
    const existing = await prisma.tenantMenu.findUnique({
      where: { tenantId_menuId: { tenantId: staff.tenantId, menuId: body.menuId } },
    });
    if (existing) throw conflict('Menu sudah ada di etalase tenant');
    const created = await prisma.tenantMenu.create({
      data: {
        tenantId: staff.tenantId,
        menuId: body.menuId,
        isAvailable: body.isAvailable ?? true,
        sortOrder: body.sortOrder ?? 0,
      },
      include: { menu: { include: { store: true } } },
    });
    ok(res, created, 201);
  })
);

adminRouter.patch(
  '/tenant-menus/:id',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const body = parse(
      z.object({
        isAvailable: z.boolean().optional(),
        sortOrder: z.number().int().min(0).optional(),
      }),
      req.body
    );
    const { id } = (req as RequestContext).params;
    const row = await prisma.tenantMenu.findFirst({ where: { id, tenantId: staff.tenantId } });
    if (!row) throw notFound('Etalase menu tidak ditemukan');
    const updated = await prisma.tenantMenu.update({ where: { id: row.id }, data: body });
    ok(res, updated);
  })
);

adminRouter.delete(
  '/tenant-menus/:id',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const row = await prisma.tenantMenu.findFirst({ where: { id, tenantId: staff.tenantId } });
    if (!row) throw notFound('Etalase menu tidak ditemukan');
    await prisma.tenantMenu.delete({ where: { id: row.id } });
    ok(res, { deleted: true });
  })
);

adminRouter.get(
  '/custom-menus',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const menus = await prisma.menu.findMany({
      where: { scope: 'TENANT_CUSTOM', tenantId: staff.tenantId },
      include: { store: { select: { id: true, name: true, slug: true } } },
      orderBy: { createdAt: 'desc' },
    });
    ok(res, menus);
  })
);

const customMenuSchema = z.object({
  name: z.string().trim().min(2).max(160),
  description: z.string().trim().max(2000).nullable().optional(),
  category: z.string().trim().max(80).nullable().optional(),
  price: z.number().int().min(0).max(100_000_000),
  imageUrl: z.string().trim().max(500).nullable().optional(),
  storeId: z.string().trim().min(1).nullable().optional(),
});

async function assertStoreForCustom(storeId: string | null | undefined): Promise<void> {
  if (!storeId) return;
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store || !store.isActive) throw badRequest('Toko harus Toko global yang aktif');
}

adminRouter.post(
  '/custom-menus',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const body = parse(customMenuSchema, req.body);
    await assertStoreForCustom(body.storeId ?? null);
    const created = await inTx(async (tx) => {
      const menu = await tx.menu.create({
        data: {
          scope: 'TENANT_CUSTOM',
          tenantId: staff.tenantId,
          storeId: body.storeId ?? null,
          name: body.name,
          description: body.description ?? null,
          category: body.category ?? null,
          price: body.price,
          imageUrl: body.imageUrl ?? null,
          createdByUserId: staff.user.id,
        },
        include: { store: { select: { id: true, name: true, slug: true } } },
      });
      await tx.tenantMenu.create({
        data: { tenantId: staff.tenantId, menuId: menu.id, isAvailable: true, sortOrder: 0 },
      });
      return menu;
    });
    ok(res, created, 201);
  })
);

adminRouter.patch(
  '/custom-menus/:id',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const body = parse(customMenuSchema.partial(), req.body);
    const menu = await prisma.menu.findFirst({
      where: { id, scope: 'TENANT_CUSTOM', tenantId: staff.tenantId },
    });
    if (!menu) throw notFound('Menu custom tidak ditemukan');
    if (body.storeId !== undefined) await assertStoreForCustom(body.storeId);
    const updated = await prisma.menu.update({
      where: { id: menu.id },
      data: {
        ...(body.name !== undefined ? { name: body.name } : {}),
        ...(body.description !== undefined ? { description: body.description } : {}),
        ...(body.category !== undefined ? { category: body.category } : {}),
        ...(body.price !== undefined ? { price: body.price } : {}),
        ...(body.imageUrl !== undefined ? { imageUrl: body.imageUrl } : {}),
        ...(body.storeId !== undefined ? { storeId: body.storeId } : {}),
      },
    });
    ok(res, updated);
  })
);

adminRouter.delete(
  '/custom-menus/:id',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const menu = await prisma.menu.findFirst({
      where: { id, scope: 'TENANT_CUSTOM', tenantId: staff.tenantId },
    });
    if (!menu) throw notFound('Menu custom tidak ditemukan');
    await prisma.menu.update({ where: { id: menu.id }, data: { isActive: false } });
    ok(res, { deactivated: true });
  })
);

// ============================================
// ORDERS
// ============================================

adminRouter.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const query = (req as RequestContext).query;
    const { page, limit, skip } = pageParams(query);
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
      tenantId: staff.tenantId,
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
        include: orderListInclude,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
    ]);
    ok(
      res,
      orders.map((order) => mapOrderSummary(order)),
      200,
      { page, limit, total }
    );
  })
);

adminRouter.get(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const order = await loadOrderDetail(staff.tenantId, id);
    if (!order) throw notFound('Order tidak ditemukan');
    ok(res, await serializeOrderDetail(order, { receiptUrl: `/api/admin/orders/${order.id}/receipt` }));
  })
);

adminRouter.post(
  '/orders/:id/payments/:paymentId/verify',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id, paymentId } = (req as RequestContext).params;

    const result = await inTx(async (tx) => {
      await lockOrder(tx, staff.tenantId, id);
      const order = await tx.order.findFirst({
        where: { id, tenantId: staff.tenantId },
        include: { items: true, payments: { where: { tenantId: staff.tenantId } } },
      });
      if (!order) throw notFound('Order tidak ditemukan');
      if (order.status !== 'WAITING_PAYMENT') {
        throw conflict('Status order tidak mengizinkan verifikasi pembayaran', 'ORDER_INVALID_STATUS');
      }
      const payment = order.payments.find((p) => p.id === paymentId);
      if (!payment) throw notFound('Pembayaran tidak ditemukan');
      if (payment.status !== 'SUBMITTED') {
        throw conflict('Pembayaran tidak berstatus SUBMITTED', 'PAYMENT_INVALID_STATUS');
      }
      const verifiedCount = await tx.payment.count({ where: { tenantId: staff.tenantId, orderId: order.id, status: 'VERIFIED' } });
      if (verifiedCount > 0) {
        throw conflict('Order sudah memiliki pembayaran terverifikasi', 'PAYMENT_ALREADY_VERIFIED');
      }

      const tenant = await tx.tenant.findUnique({ where: { id: staff.tenantId } });
      if (!tenant) throw notFound();

      let receiptNumber = makeNumber('RCP');
      while (await tx.receipt.findUnique({ where: { receiptNumber } })) receiptNumber = makeNumber('RCP');
      let resiNumber = makeNumber('JST');
      while (await tx.resiTracking.findUnique({ where: { resiNumber } })) resiNumber = makeNumber('JST');
      const trackingToken = randomBytes(32).toString('hex');

      const generatedAt = new Date();
      const receiptData: ReceiptData = {
        tenantName: tenant.name,
        tenantContact: tenant.contactWhatsapp,
        receiptNumber,
        orderNumber: order.orderNumber,
        resiNumber,
        generatedAt: formatWib(generatedAt),
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        senderName: payment.senderName,
        paymentMethod: payment.method,
        items: order.items.map((item) => ({
          menuName: item.menuName,
          storeName: item.storeName,
          quantity: item.quantity,
          menuPrice: item.menuPrice,
          jastipFeePerItem: item.jastipFeePerItem,
          lineTotal: item.lineTotal,
        })),
        subtotal: order.subtotal,
        jastipTotal: order.jastipTotal,
        grandTotal: order.grandTotal,
      };

      // Render PNG before DB mutations; failure aborts the transaction.
      const png = renderReceiptPng(receiptData);
      const saved = await savePrivateFile(png, 'receipts', '.png');

      await tx.payment.update({
        where: { id: payment.id, tenantId: staff.tenantId, status: 'SUBMITTED' },
        data: { status: 'VERIFIED', verifiedByUserId: staff.user.id, verifiedAt: generatedAt },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'PAYMENT_VERIFIED', paidVerifiedAt: generatedAt },
      });
      await tx.receipt.create({
        data: {
          tenantId: staff.tenantId,
          orderId: order.id,
          paymentId: payment.id,
          receiptNumber,
          generatedAt,
          fileUrl: saved.stored,
          fileName: `${receiptNumber}.png`,
          mimeType: 'image/png',
          payload: toJsonField(receiptData),
        },
      });
      await tx.resiTracking.create({
        data: {
          tenantId: staff.tenantId,
          orderId: order.id,
          resiNumber,
          trackingTokenHash: sha256Hex(trackingToken),
        },
      });
      await addHistory(tx, {
        tenantId: staff.tenantId,
        orderId: order.id,
        fromStatus: 'WAITING_PAYMENT',
        toStatus: 'PAYMENT_VERIFIED',
        actorRole: 'ADMIN_JASTIPER',
        actorUserId: staff.user.id,
        note: 'Pembayaran diverifikasi',
        metadata: { paymentId: payment.id, receiptNumber, resiNumber },
      });
      const detail = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!detail) throw notFound();
      return { detail, trackingToken, resiNumber };
    });

    ok(res, {
      order: await serializeOrderDetail(result.detail, { receiptUrl: `/api/admin/orders/${id}/receipt` }),
      receiptUrl: `/api/admin/orders/${id}/receipt`,
      receiptNumber: result.detail.receipt?.receiptNumber ?? null,
      resiNumber: result.resiNumber,
      trackingToken: result.trackingToken,
      trackingPath: `/track/${result.trackingToken}`,
    });
  })
);

adminRouter.post(
  '/orders/:id/payments/:paymentId/reject',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id, paymentId } = (req as RequestContext).params;
    const body = parse(z.object({ reason: z.string().trim().min(3).max(500) }), req.body);

    const detail = await inTx(async (tx) => {
      await lockOrder(tx, staff.tenantId, id);
      const order = await tx.order.findFirst({ where: { id, tenantId: staff.tenantId } });
      if (!order) throw notFound('Order tidak ditemukan');
      if (order.status !== 'WAITING_PAYMENT') {
        throw conflict('Order bukan dalam status Menunggu Pembayaran', 'ORDER_INVALID_STATUS');
      }
      const payment = await tx.payment.findFirst({
        where: { id: paymentId, orderId: order.id, tenantId: staff.tenantId },
      });
      if (!payment) throw notFound('Pembayaran tidak ditemukan');
      if (payment.status !== 'SUBMITTED') {
        throw conflict('Pembayaran tidak berstatus SUBMITTED', 'PAYMENT_INVALID_STATUS');
      }
      await tx.payment.update({
        where: { id: payment.id, tenantId: staff.tenantId, status: 'SUBMITTED' },
        data: {
          status: 'REJECTED',
          rejectedByUserId: staff.user.id,
          rejectedAt: new Date(),
          rejectionReason: body.reason,
        },
      });
      await addHistory(tx, {
        tenantId: staff.tenantId,
        orderId: order.id,
        fromStatus: 'WAITING_PAYMENT',
        toStatus: 'WAITING_PAYMENT',
        actorRole: 'ADMIN_JASTIPER',
        actorUserId: staff.user.id,
        note: `Bukti bayar ditolak: ${body.reason}`,
        metadata: { paymentId: payment.id, rejected: true },
      });
      const updated = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!updated) throw notFound();
      return updated;
    });

    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/admin/orders/${id}/receipt` }));
  })
);

adminRouter.post(
  '/orders/:id/ready',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const detail = await inTx(async (tx) => {
      await lockOrder(tx, staff.tenantId, id);
      const order = await tx.order.findFirst({ where: { id, tenantId: staff.tenantId } });
      if (!order) throw notFound('Order tidak ditemukan');
      if (order.status !== 'PAYMENT_VERIFIED') {
        throw conflict('Order harus berstatus Pembayaran Diverifikasi', 'ORDER_INVALID_STATUS');
      }
      const now = new Date();
      await tx.order.update({ where: { id: order.id }, data: { status: 'READY_TO_PROCESS', readyAt: now } });
      await addHistory(tx, {
        tenantId: staff.tenantId,
        orderId: order.id,
        fromStatus: 'PAYMENT_VERIFIED',
        toStatus: 'READY_TO_PROCESS',
        actorRole: 'ADMIN_JASTIPER',
        actorUserId: staff.user.id,
        note: 'Order siap diproses',
      });
      const updated = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!updated) throw notFound();
      return updated;
    });
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/admin/orders/${id}/receipt` }));
  })
);

adminRouter.post(
  '/orders/:id/assign',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const body = parse(z.object({
      assigneeUserId: z.string().min(1),
      expectedAssignmentId: z.string().min(1).nullish(),
    }), req.body);
    if (!staff.tenant.allowManualAssign) {
      throw conflict('Assign manual tidak diaktifkan untuk tenant ini', 'MANUAL_ASSIGN_DISABLED');
    }
    const detail = await inTx(async (tx) => {
      await lockOrder(tx, staff.tenantId, id);
      const order = await tx.order.findFirst({ where: { id, tenantId: staff.tenantId } });
      if (!order) throw notFound('Order tidak ditemukan');
      if (order.status !== 'READY_TO_PROCESS') {
        throw conflict('Order harus berstatus Siap Diproses', 'ORDER_INVALID_STATUS');
      }
      const membership = await tx.tenantMembership.findUnique({
        where: { tenantId_userId: { tenantId: staff.tenantId, userId: body.assigneeUserId } },
        include: { user: true },
      });
      if (
        !membership ||
        membership.status !== 'ACTIVE' ||
        membership.role !== 'RE_JASTIPER' ||
        membership.user.status !== 'ACTIVE'
      ) {
        throw badRequest('Assignee harus Re-Jastiper aktif di tenant ini');
      }
      const now = new Date();
      const active = await tx.assignment.findFirst({
        where: { orderId: order.id, tenantId: staff.tenantId, status: 'ACTIVE' },
        select: { id: true },
      });
      if ((active?.id ?? null) !== (body.expectedAssignmentId ?? null)) {
        throw conflict('Penugasan berubah. Muat ulang order sebelum menugaskan kembali.', 'ASSIGNMENT_CHANGED');
      }
      if (active) {
        await tx.assignment.update({
          where: { id: active.id, tenantId: staff.tenantId },
          data: { status: 'RELEASED', releasedAt: now, releaseReason: 'REASSIGNED' },
        });
      }
      await tx.assignment.create({
        data: {
          tenantId: staff.tenantId,
          orderId: order.id,
          assigneeUserId: body.assigneeUserId,
          assignedByUserId: staff.user.id,
          source: 'MANUAL_ASSIGN',
          status: 'ACTIVE',
        },
      });
      await addHistory(tx, {
        tenantId: staff.tenantId,
        orderId: order.id,
        fromStatus: 'READY_TO_PROCESS',
        toStatus: 'READY_TO_PROCESS',
        actorRole: 'ADMIN_JASTIPER',
        actorUserId: staff.user.id,
        note: `Order di-assign ke ${membership.user.name}`,
        metadata: { assigneeUserId: body.assigneeUserId },
      });
      const updated = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!updated) throw notFound();
      return updated;
    });
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/admin/orders/${id}/receipt` }));
  })
);

adminRouter.post(
  '/orders/:id/start',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const detail = await inTx(async (tx) => {
      await lockOrder(tx, staff.tenantId, id);
      const order = await tx.order.findFirst({ where: { id, tenantId: staff.tenantId } });
      if (!order) throw notFound('Order tidak ditemukan');
      if (order.status !== 'READY_TO_PROCESS') {
        throw conflict('Order harus berstatus Siap Diproses', 'ORDER_INVALID_STATUS');
      }
      const active = await tx.assignment.findFirst({
        where: { orderId: order.id, tenantId: staff.tenantId, status: 'ACTIVE' },
      });
      if (active) throw conflict('Order sudah memiliki assignment aktif', 'ORDER_ALREADY_ASSIGNED');
      const now = new Date();
      await tx.assignment.create({
        data: {
          tenantId: staff.tenantId,
          orderId: order.id,
          assigneeUserId: staff.user.id,
          assignedByUserId: staff.user.id,
          source: 'SELF',
          status: 'ACTIVE',
        },
      });
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'IN_PROCESS', processingStartedAt: now },
      });
      await addHistory(tx, {
        tenantId: staff.tenantId,
        orderId: order.id,
        fromStatus: 'READY_TO_PROCESS',
        toStatus: 'IN_PROCESS',
        actorRole: 'ADMIN_JASTIPER',
        actorUserId: staff.user.id,
        note: 'Admin memproses sendiri',
      });
      const updated = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!updated) throw notFound();
      return updated;
    });
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/admin/orders/${id}/receipt` }));
  })
);

adminRouter.post(
  '/orders/:id/proof-of-purchase',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const parsed = await parseUpload(req as RequestContext);
    const upload = extractSingleFile(parsed, 'proof') || extractSingleFile(parsed, 'file');
    const { file, mimeType, ext } = assertAllowedImage(upload, { allowPdf: true, label: 'Bukti pembelian' });
    const note = (parsed.fields.note || '').trim() || null;
    const saved = await savePrivateFile(file.data, 'proofs', ext);

    const detail = await inTx(async (tx) => {
      await lockOrder(tx, staff.tenantId, id);
      const order = await tx.order.findFirst({
        where: { id, tenantId: staff.tenantId },
        include: { assignments: { where: { status: 'ACTIVE' } } },
      });
      if (!order) throw notFound('Order tidak ditemukan');
      const active = order.assignments[0];
      if (!active || active.assigneeUserId !== staff.user.id) {
        throw forbidden('Hanya assignee aktif yang boleh mengunggah bukti pembelian');
      }
      if (order.status !== 'IN_PROCESS' && order.status !== 'PURCHASE_PROOF_UPLOADED') {
        throw conflict('Status order tidak mengizinkan unggah bukti pembelian', 'ORDER_INVALID_STATUS');
      }
      const now = new Date();
      await tx.proofOfPurchase.create({
        data: {
          tenantId: staff.tenantId,
          orderId: order.id,
          uploadedByUserId: staff.user.id,
          fileUrl: saved.stored,
          fileName: file.fileName || `proof${ext}`,
          mimeType,
          sizeBytes: file.data.length,
          note,
        },
      });
      if (order.status === 'IN_PROCESS') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'PURCHASE_PROOF_UPLOADED', proofUploadedAt: now },
        });
        await addHistory(tx, {
          tenantId: staff.tenantId,
          orderId: order.id,
          fromStatus: 'IN_PROCESS',
          toStatus: 'PURCHASE_PROOF_UPLOADED',
          actorRole: 'ADMIN_JASTIPER',
          actorUserId: staff.user.id,
          note: 'Bukti pembelian diunggah',
        });
      }
      const updated = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!updated) throw notFound();
      return updated;
    });
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/admin/orders/${id}/receipt` }), 201);
  })
);

adminRouter.post(
  '/orders/:id/complete',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const detail = await inTx(async (tx) => {
      await lockOrder(tx, staff.tenantId, id);
      const order = await tx.order.findFirst({
        where: { id, tenantId: staff.tenantId },
        include: { _count: { select: { proofs: true } } },
      });
      if (!order) throw notFound('Order tidak ditemukan');
      if (order.status !== 'PURCHASE_PROOF_UPLOADED') {
        throw conflict('Order harus berstatus Bukti Pembelian Diunggah', 'ORDER_INVALID_STATUS');
      }
      if (order._count.proofs < 1) {
        throw conflict('Minimal satu bukti pembelian wajib tersimpan', 'PROOF_REQUIRED');
      }
      const now = new Date();
      await tx.order.update({ where: { id: order.id }, data: { status: 'COMPLETED', completedAt: now } });
      const completed = await tx.assignment.updateMany({
        where: { orderId: order.id, tenantId: staff.tenantId, status: 'ACTIVE' },
        data: { status: 'COMPLETED' },
      });
      if (completed.count !== 1) throw conflict('Order harus memiliki satu penugasan aktif', 'ASSIGNMENT_CHANGED');
      await addHistory(tx, {
        tenantId: staff.tenantId,
        orderId: order.id,
        fromStatus: 'PURCHASE_PROOF_UPLOADED',
        toStatus: 'COMPLETED',
        actorRole: 'ADMIN_JASTIPER',
        actorUserId: staff.user.id,
        note: 'Order selesai',
      });
      const updated = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!updated) throw notFound();
      return updated;
    });
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/admin/orders/${id}/receipt` }));
  })
);

adminRouter.post(
  '/orders/:id/fail',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const body = parse(z.object({ reason: z.string().trim().min(3).max(500) }), req.body);
    const detail = await inTx(async (tx) => {
      await lockOrder(tx, staff.tenantId, id);
      const order = await tx.order.findFirst({ where: { id, tenantId: staff.tenantId } });
      if (!order) throw notFound('Order tidak ditemukan');
      if (order.status === 'COMPLETED' || order.status === 'FAILED_EXPIRED') {
        throw conflict('Status terminal tidak dapat diubah', 'ORDER_INVALID_STATUS');
      }
      const now = new Date();
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: 'FAILED_EXPIRED',
          failureReason: body.reason,
          failedByUserId: staff.user.id,
          failedAt: now,
        },
      });
      await tx.assignment.updateMany({
        where: { orderId: order.id, tenantId: staff.tenantId, status: 'ACTIVE' },
        data: { status: 'RELEASED', releasedAt: now, releaseReason: 'ORDER_FAILED' },
      });
      await addHistory(tx, {
        tenantId: staff.tenantId,
        orderId: order.id,
        fromStatus: order.status,
        toStatus: 'FAILED_EXPIRED',
        actorRole: 'ADMIN_JASTIPER',
        actorUserId: staff.user.id,
        note: body.reason,
      });
      const updated = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!updated) throw notFound();
      return updated;
    });
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/admin/orders/${id}/receipt` }));
  })
);

adminRouter.get(
  '/orders/:id/receipt',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const receipt = await prisma.receipt.findFirst({ where: { orderId: id, tenantId: staff.tenantId } });
    if (!receipt) throw notFound('Receipt belum diterbitkan');
    const buffer = await readPrivateFile(receipt.fileUrl);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `inline; filename="${receipt.fileName}"`);
    res.send(buffer);
  })
);

