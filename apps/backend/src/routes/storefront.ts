import { Router, type Request, type Response, type Router as RouterType } from 'express';
import { randomBytes } from 'node:crypto';
import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import {
  hashPassword,
  normalizeEmail,
  normalizePhone,
  verifyPassword,
  createCustomerAccessToken,
  createCustomerRefreshToken,
  createTrackingToken,
  verifyCustomerToken,
  verifyAnyToken,
} from '@jastip/auth';
import { ORDER_STATUS_LABELS, type OrderStatus } from '@jastip/shared-types';
import { lockOrder, prisma } from '../lib/prisma';
import {
  AppError,
  asyncHandler,
  badRequest,
  conflict,
  newPassword,
  notFound,
  ok,
  parse,
  rateLimited,
  unauthorized,
} from '../lib/http';
import {
  activeCustomerSession,
  requireCustomer,
  requireTracking,
  resolveStorefrontTenant,
  type RequestContext,
  type StorefrontTenantContext,
} from '../lib/context';
import { assertProof, extractSingleFile, parseUpload, readPrivateFile, signPrivateKey, withPrivateFile } from '../lib/upload';
import { MAX_ORDER_LINES, MAX_SENDER_LENGTH, preflightReceipt } from '../lib/receipt';
import { toJsonField } from '../lib/json';
import { loadOrderDetail, serializeOrderDetail, sha256Hex } from '../lib/serialize';

export const storefrontRouter: RouterType = Router();
storefrontRouter.use(resolveStorefrontTenant);

function tenantOf(req: Request): StorefrontTenantContext {
  const tenant = (req as RequestContext).storefrontTenant;
  if (!tenant) throw notFound('Tenant tidak ditemukan', 'TENANT_NOT_FOUND');
  return tenant;
}

function checkoutCustomer(req: Request) {
  const authorization = req.headers.authorization;
  if (authorization === undefined) return undefined;
  if (!/^Bearer \S+$/i.test(authorization)) throw unauthorized('Token customer tidak valid');
  return requireCustomer(req);
}

// In-memory rate limit for tracking verify (MVP single instance).
const trackingAttempts = new Map<string, number[]>();
const TRACKING_WINDOW_MS = 5 * 60 * 1000;
const TRACKING_MAX_ATTEMPTS = 10;

function consumeTrackingAttempt(key: string): void {
  const now = Date.now();
  const recent = (trackingAttempts.get(key) || []).filter((ts) => now - ts < TRACKING_WINDOW_MS);
  if (recent.length >= TRACKING_MAX_ATTEMPTS) {
    throw rateLimited('Terlalu banyak percobaan verifikasi tracking. Coba lagi beberapa saat.');
  }
  recent.push(now);
  trackingAttempts.set(key, recent);
  setTimeout(() => {
    if (trackingAttempts.get(key) === recent) trackingAttempts.delete(key);
  }, TRACKING_WINDOW_MS).unref();
}

async function inTx<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(fn, { timeout: 15000 });
}

function makeOrderNumber(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `ORD-${date}-${randomBytes(3).toString('hex').toUpperCase()}`;
}

async function findOrderByAccessToken(tenantId: string, rawToken: string) {
  const order = await prisma.order.findFirst({
    where: { tenantId, accessTokenHash: sha256Hex(rawToken) },
    select: { id: true },
  });
  if (!order) throw notFound('Order tidak ditemukan');
  const detail = await loadOrderDetail(tenantId, order.id);
  if (!detail) throw notFound('Order tidak ditemukan');
  return detail;
}

async function sendReceiptFile(res: Response, receipt: { fileUrl: string; fileName: string }): Promise<void> {
  const buffer = await readPrivateFile(receipt.fileUrl);
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Content-Disposition', `inline; filename="${receipt.fileName}"`);
  res.send(buffer);
}

async function mapStorefrontOrder(
  order: NonNullable<Awaited<ReturnType<typeof loadOrderDetail>>>,
  opts: { receiptUrl: string }
) {
  const base = await serializeOrderDetail(order, { receiptUrl: opts.receiptUrl });
  return {
    id: base.id,
    orderNumber: base.orderNumber,
    status: base.status,
    statusLabel: base.statusLabel,
    customer: {
      name: base.customer.name,
      phone: base.customer.phone,
      note: base.customer.note,
    },
    subtotal: base.subtotal,
    jastipTotal: base.jastipTotal,
    grandTotal: base.grandTotal,
    failureReason: base.failureReason,
    createdAt: base.createdAt,
    paidVerifiedAt: base.paidVerifiedAt,
    completedAt: base.completedAt,
    qris: base.qris,
    items: base.items,
    latestPayment: base.latestPayment
      ? {
          id: base.latestPayment.id,
          status: base.latestPayment.status,
          amount: base.latestPayment.amount,
          senderName: base.latestPayment.senderName,
          customerNote: base.latestPayment.customerNote,
          submittedAt: base.latestPayment.submittedAt,
          rejectionReason: base.latestPayment.rejectionReason,
          proofUrl: base.latestPayment.proofUrl,
        }
      : null,
    payments: base.payments.map((p) => ({
      id: p.id,
      status: p.status,
      amount: p.amount,
      senderName: p.senderName,
      submittedAt: p.submittedAt,
      rejectionReason: p.rejectionReason,
    })),
    receipt: base.receipt,
    resi: base.resi,
    proofs: base.proofs.map((p) => ({
      id: p.id,
      fileUrl: p.fileUrl,
      fileName: p.fileName,
      mimeType: p.mimeType,
      note: p.note,
      createdAt: p.createdAt,
    })),
    proofPrivacyWarning: base.proofPrivacyWarning,
    timeline: base.timeline.map((t) => ({
      fromStatus: t.fromStatus,
      toStatus: t.toStatus,
      toStatusLabel: ORDER_STATUS_LABELS[t.toStatus as OrderStatus] ?? t.toStatus,
      note: t.note,
      createdAt: t.createdAt,
    })),
  };
}

async function mapTrackingOrder(
  order: NonNullable<Awaited<ReturnType<typeof loadOrderDetail>>>,
  opts: { receiptUrl: string }
) {
  const mapped = await mapStorefrontOrder(order, opts);
  return {
    orderNumber: mapped.orderNumber,
    status: mapped.status,
    statusLabel: mapped.statusLabel,
    failureReason: mapped.failureReason,
    resi: mapped.resi,
    createdAt: mapped.createdAt,
    paidVerifiedAt: mapped.paidVerifiedAt,
    completedAt: mapped.completedAt,
    customerName: mapped.customer.name,
    items: mapped.items,
    subtotal: mapped.subtotal,
    jastipTotal: mapped.jastipTotal,
    grandTotal: mapped.grandTotal,
    receipt: mapped.receipt,
    proofs: mapped.proofs,
    proofPrivacyWarning: mapped.proofPrivacyWarning,
    timeline: mapped.timeline,
  };
}

// ============================================
// CONTEXT & CATALOG
// ============================================

storefrontRouter.get(
  '/context',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const qris = await prisma.qrisAccount.findFirst({
      where: { tenantId: tenant.id, isActive: true },
      select: { id: true },
    });
    ok(res, {
      tenantId: tenant.id,
      name: tenant.name,
      slug: tenant.slug,
      description: tenant.description,
      logoUrl: tenant.logoUrl,
      primaryColor: tenant.primaryColor,
      contactWhatsapp: tenant.contactWhatsapp,
      jastipFeePerItem: tenant.jastipFeePerItem,
      allowManualAssign: tenant.allowManualAssign,
      allowPoolClaim: tenant.allowPoolClaim,
      hostname: tenant.hostname,
      qrisReady: Boolean(qris),
    });
  })
);

storefrontRouter.get(
  '/catalog',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const query = (req as RequestContext).query;
    const storeId = typeof query.storeId === 'string' ? query.storeId : undefined;
    const category = typeof query.category === 'string' ? query.category : undefined;
    const q = typeof query.q === 'string' ? query.q.trim() : undefined;

    const rows = await prisma.tenantMenu.findMany({
      where: {
        tenantId: tenant.id,
        isAvailable: true,
        menu: {
          isActive: true,
          ...(storeId ? { storeId } : {}),
          ...(category ? { category } : {}),
          ...(q ? { name: { contains: q } } : {}),
          OR: [{ storeId: null }, { store: { isActive: true } }],
        },
      },
      include: {
        menu: {
          include: { store: { select: { id: true, name: true, slug: true, isActive: true } } },
        },
      },
      orderBy: [{ sortOrder: 'asc' }, { menu: { name: 'asc' } }],
    });

    const items = rows
      .filter((row) => !row.menu.store || row.menu.store.isActive)
      .map((row) => ({
        menuId: row.menu.id,
        name: row.menu.name,
        description: row.menu.description,
        imageUrl: row.menu.imageUrl,
        category: row.menu.category,
        store: row.menu.store
          ? { id: row.menu.store.id, name: row.menu.store.name, slug: row.menu.store.slug }
          : null,
        price: row.menu.price,
        jastipFeePerItem: tenant.jastipFeePerItem,
        isAvailable: row.isAvailable && row.menu.isActive,
      }));
    ok(res, items);
  })
);

// ============================================
// ORDERS
// ============================================

const createOrderSchema = z.object({
  attemptKey: z.string().regex(/^[a-f0-9]{64}$/),
  items: z
    .array(
      z.object({
        menuId: z.string().min(1),
        quantity: z.number().int().min(1).max(999),
        notes: z.string().trim().max(300).nullable().optional(),
      })
    )
    .min(1)
    .max(MAX_ORDER_LINES),
  customer: z.object({
    name: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(6).max(30),
    note: z.string().trim().max(500).nullable().optional(),
  }),
});

storefrontRouter.post(
  '/orders',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const body = parse(createOrderSchema, req.body);
    const phone = normalizePhone(body.customer.phone);
    if (!phone) throw badRequest('Nomor HP tidak valid');
    const customerCtx = await checkoutCustomer(req);
    const customerId = customerCtx?.customer.id ?? null;
    res.setHeader('Cache-Control', 'no-store');
    const checkoutAttemptHash = sha256Hex(`attempt:${body.attemptKey}`);
    const checkoutPayloadHash = sha256Hex(JSON.stringify({
      tenantId: tenant.id, customerId, customer: { ...body.customer, phone, note: body.customer.note ?? null },
      items: body.items.map(item => ({ ...item, notes: item.notes ?? null })),
    }));
    const rawAccessToken = sha256Hex(JSON.stringify(['order', body.attemptKey, tenant.id, customerId]));
    const accessTokenHash = sha256Hex(rawAccessToken);
    const include = { items: true, qrisAccount: true } as const;
    const replay = async () => {
      const order = await prisma.order.findUnique({ where: { checkoutAttemptHash }, include });
      if (!order) return null;
      if (order.tenantId !== tenant.id || order.customerId !== customerId ||
          order.checkoutPayloadHash !== checkoutPayloadHash || order.accessTokenHash !== accessTokenHash) {
        throw conflict('Percobaan checkout tidak cocok', 'CHECKOUT_CONFLICT');
      }
      return order;
    };
    const existing = await replay();
    if (existing) return sendCheckout(res, existing, rawAccessToken, 200);

    const menuIds = [...new Set(body.items.map((item) => item.menuId))];
    const tenantMenus = await prisma.tenantMenu.findMany({
      where: {
        tenantId: tenant.id,
        menuId: { in: menuIds },
        isAvailable: true,
        menu: { isActive: true },
      },
      include: { menu: { include: { store: true } } },
    });
    const byMenuId = new Map(tenantMenus.map((tm) => [tm.menuId, tm]));

    let subtotal = 0;
    let jastipTotal = 0;
    const itemRows: Array<{
      tenantId: string;
      menuId: string;
      storeId: string | null;
      storeName: string | null;
      menuName: string;
      menuPrice: number;
      jastipFeePerItem: number;
      quantity: number;
      lineTotal: number;
      notes: string | null;
    }> = [];

    for (const item of body.items) {
      const tm = byMenuId.get(item.menuId);
      if (!tm) throw badRequest('Menu tidak tersedia di etalase tenant', 'ITEM_UNAVAILABLE');
      const menu = tm.menu;
      if (menu.store && !menu.store.isActive) {
        throw badRequest('Toko menu sedang tidak aktif', 'ITEM_UNAVAILABLE');
      }
      const fee = tenant.jastipFeePerItem;
      const lineTotal = (menu.price + fee) * item.quantity;
      subtotal += menu.price * item.quantity;
      jastipTotal += fee * item.quantity;
      itemRows.push({
        tenantId: tenant.id,
        menuId: menu.id,
        storeId: menu.storeId,
        storeName: menu.store?.name ?? null,
        menuName: menu.name,
        menuPrice: menu.price,
        jastipFeePerItem: fee,
        quantity: item.quantity,
        lineTotal,
        notes: item.notes ?? null,
      });
    }

    const grandTotal = subtotal + jastipTotal;
    if (grandTotal < 1 || grandTotal > 2_147_483_647) {
      throw badRequest('Total order harus antara Rp 1 dan Rp 2.147.483.647');
    }
    const qris = await prisma.qrisAccount.findFirst({
      where: { tenantId: tenant.id, isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    if (!qris) throw conflict('Tenant belum memiliki QRIS aktif', 'QRIS_NOT_READY');

    let orderNumber = makeOrderNumber();
    for (let i = 0; i < 5; i++) {
      const taken = await prisma.order.findUnique({
        where: { tenantId_orderNumber: { tenantId: tenant.id, orderNumber } },
      });
      if (!taken) break;
      orderNumber = makeOrderNumber();
    }

    preflightReceipt({
      tenantName: tenant.name,
      tenantContact: tenant.contactWhatsapp,
      orderNumber,
      customerName: body.customer.name,
      customerPhone: phone,
      items: itemRows,
      subtotal,
      jastipTotal,
      grandTotal,
    });

    const order = await inTx(async (tx) => {
      const created = await tx.order.create({
        data: {
          tenantId: tenant.id,
          orderNumber,
          customerId: customerCtx?.customer.id ?? null,
          customerName: body.customer.name,
          customerPhone: phone,
          customerNote: body.customer.note ?? null,
          status: 'WAITING_PAYMENT',
          subtotal,
          jastipTotal,
          grandTotal,
          qrisAccountId: qris.id,
          accessTokenHash,
          checkoutAttemptHash,
          checkoutPayloadHash,
          items: { create: itemRows },
        },
        include,
      });
      await tx.orderStatusHistory.create({
        data: {
          tenantId: tenant.id,
          orderId: created.id,
          fromStatus: null,
          toStatus: 'WAITING_PAYMENT',
          actorRole: customerCtx ? 'CUSTOMER' : 'SYSTEM',
          actorCustomerId: customerCtx?.customer.id ?? null,
          note: 'Order dibuat',
          metadata: toJsonField({ orderNumber }),
        },
      });
      return created;
    }).catch(async (error: unknown) => {
      if (!(error instanceof Error) || !('code' in error) || error.code !== 'P2002') throw error;
      const winner = await replay();
      if (!winner) throw error;
      sendCheckout(res, winner, rawAccessToken, 200);
      return null;
    });
    if (order) sendCheckout(res, order, rawAccessToken, 201);
  })
);

function sendCheckout(res: Response, order: Prisma.OrderGetPayload<{ include: { items: true; qrisAccount: true } }>, rawAccessToken: string, status: number) {
    const qris = order.qrisAccount;
    ok(
      res,
      {
        orderId: order.id,
        orderNumber: order.orderNumber,
        accessToken: rawAccessToken,
        status: order.status,
        statusLabel: ORDER_STATUS_LABELS[order.status as OrderStatus],
        subtotal: order.subtotal,
        jastipTotal: order.jastipTotal,
        grandTotal: order.grandTotal,
        items: order.items.map((item) => ({
          menuName: item.menuName,
          storeName: item.storeName,
          menuPrice: item.menuPrice,
          jastipFeePerItem: item.jastipFeePerItem,
          quantity: item.quantity,
          lineTotal: item.lineTotal,
          notes: item.notes,
        })),
        qris: {
          qrisImageUrl: qris.qrisImageUrl,
          merchantName: qris.merchantName,
          label: qris.label,
        },
        paymentInstructions:
          'Scan QRIS di atas, bayar sesuai grand total, lalu unggah bukti bayar dan isi nama pengirim.',
      },
      status
    );
}

storefrontRouter.get(
  '/orders/:accessToken',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const { accessToken } = (req as RequestContext).params;
    const order = await findOrderByAccessToken(tenant.id, accessToken);
    ok(res, await mapStorefrontOrder(order, { receiptUrl: `/api/storefront/orders/${accessToken}/receipt` }));
  })
);

storefrontRouter.post(
  '/orders/:accessToken/payments',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const { accessToken } = (req as RequestContext).params;
    const customerCtx = await checkoutCustomer(req);
    const orderRef = await prisma.order.findFirst({
      where: { tenantId: tenant.id, accessTokenHash: sha256Hex(accessToken) },
      include: { payments: true },
    });
    if (!orderRef) throw notFound('Order tidak ditemukan');
    if (orderRef.status !== 'WAITING_PAYMENT') {
      throw conflict('Order tidak dalam status Menunggu Pembayaran', 'ORDER_INVALID_STATUS');
    }
    if (orderRef.payments.some((p) => p.status === 'SUBMITTED')) {
      throw conflict('Masih ada bukti bayar yang menunggu verifikasi', 'PAYMENT_PENDING');
    }

    const parsed = await parseUpload(req as RequestContext);
    const senderName = (parsed.fields.senderName || '').trim();
    if (senderName.length < 2) throw badRequest('Nama pengirim wajib diisi');
    if (senderName.length > MAX_SENDER_LENGTH) throw badRequest(`Nama pengirim maksimal ${MAX_SENDER_LENGTH} karakter`);
    const customerNote = (parsed.fields.note || '').trim() || null;
    const upload = extractSingleFile(parsed, 'proof') || extractSingleFile(parsed, 'file');
    const { file, mimeType, ext } = await assertProof(upload, 'Bukti bayar');
    const payment = await withPrivateFile(tenant.id, orderRef.id, 'payments', async (tx, save) => {
      await lockOrder(tx, tenant.id, orderRef.id);
      const waiting = await tx.order.findFirst({
        where: { id: orderRef.id, tenantId: tenant.id, status: 'WAITING_PAYMENT', payments: { none: { status: { in: ['SUBMITTED', 'VERIFIED'] } } } },
        select: { id: true },
      });
      if (!waiting) throw conflict('Status order atau pembayaran berubah', 'PAYMENT_PENDING');
      const proofUrl = await save(file.data, ext);
      const created = await tx.payment.create({
        data: {
          tenantId: tenant.id,
          orderId: orderRef.id,
          amount: orderRef.grandTotal,
          method: 'QRIS_STATIC',
          status: 'SUBMITTED',
          proofUrl,
          senderName,
          customerNote,
        },
      });
      await tx.orderStatusHistory.create({
        data: {
          tenantId: tenant.id,
          orderId: orderRef.id,
          fromStatus: 'WAITING_PAYMENT',
          toStatus: 'WAITING_PAYMENT',
          actorRole: 'CUSTOMER',
          actorCustomerId: customerCtx?.customer.id ?? null,
          note: 'Bukti bayar diunggah',
          metadata: toJsonField({ paymentId: created.id }),
        },
      });
      return created;
    });

    ok(
      res,
      {
        id: payment.id,
        amount: payment.amount,
        method: payment.method,
        status: payment.status,
        senderName: payment.senderName,
        customerNote: payment.customerNote,
        submittedAt: payment.submittedAt,
        proofUrl: await signPrivateKey(payment.proofUrl),
      },
      201
    );
  })
);

storefrontRouter.get(
  '/orders/:accessToken/receipt',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const { accessToken } = (req as RequestContext).params;
    const order = await prisma.order.findFirst({
      where: { tenantId: tenant.id, accessTokenHash: sha256Hex(accessToken) },
      include: { receipt: true },
    });
    if (!order) throw notFound('Order tidak ditemukan');
    if (!order.receipt) throw notFound('Receipt belum diterbitkan');
    await sendReceiptFile(res, order.receipt);
  })
);

// ============================================
// TRACKING
// ============================================

const trackingVerifySchema = z.object({
  resiNumber: z.string().trim().min(3).max(80).optional(),
  trackingToken: z.string().trim().min(10).max(300).optional(),
  phone: z.string().trim().min(6).max(30),
});

storefrontRouter.post(
  '/tracking/verify',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    consumeTrackingAttempt(`${tenant.id}:${req.ip}`);
    const body = parse(trackingVerifySchema, req.body);
    if (!body.resiNumber && !body.trackingToken) {
      throw badRequest('Nomor resi atau tautan tracking wajib diisi');
    }
    const phone = normalizePhone(body.phone);
    if (!phone) throw badRequest('Nomor HP tidak valid');

    let orderId: string | null = null;
    if (body.trackingToken) {
      const resi = await prisma.resiTracking.findUnique({
        where: { trackingTokenHash: sha256Hex(body.trackingToken) },
        include: { order: { select: { id: true, tenantId: true, customerPhone: true } } },
      });
      if (resi && resi.tenantId === tenant.id && resi.order.customerPhone === phone) {
        orderId = resi.order.id;
      }
    } else if (body.resiNumber) {
      const resi = await prisma.resiTracking.findUnique({
        where: { resiNumber: body.resiNumber },
        include: { order: { select: { id: true, tenantId: true, customerPhone: true } } },
      });
      if (resi && resi.tenantId === tenant.id && resi.order.customerPhone === phone) {
        orderId = resi.order.id;
      }
    }
    if (!orderId) {
      throw notFound('Data tracking tidak ditemukan. Periksa kembali nomor resi dan nomor HP.', 'TRACKING_NOT_FOUND');
    }
    const trackingAccessToken = await createTrackingToken(orderId, tenant.id);
    ok(res, { trackingAccessToken, expiresInSeconds: 1800 });
  })
);

storefrontRouter.get(
  '/tracking/order',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const { claims } = await requireTracking(req);
    if (claims.tenantId !== tenant.id) throw notFound('Data tracking tidak ditemukan');
    const detail = await loadOrderDetail(tenant.id, claims.orderId);
    if (!detail) throw notFound('Data tracking tidak ditemukan');
    ok(res, await mapTrackingOrder(detail, { receiptUrl: '/api/storefront/tracking/receipt' }));
  })
);

storefrontRouter.get(
  '/tracking/receipt',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const { claims } = await requireTracking(req);
    if (claims.tenantId !== tenant.id) throw notFound('Receipt tidak ditemukan');
    const receipt = await prisma.receipt.findFirst({ where: { tenantId: tenant.id, orderId: claims.orderId } });
    if (!receipt) throw notFound('Receipt belum diterbitkan');
    await sendReceiptFile(res, receipt);
  })
);

// ============================================
// CUSTOMER AUTH (PER TENANT)
// ============================================

function serializeCustomer(customer: {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  status: string;
  createdAt: Date;
}) {
  return {
    id: customer.id,
    name: customer.name,
    phone: customer.phone,
    email: customer.email,
    status: customer.status,
    createdAt: customer.createdAt,
  };
}

const registerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(6).max(30),
  email: z.string().email().optional().nullable(),
  password: newPassword,
});

storefrontRouter.post(
  '/auth/register',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const body = parse(registerSchema, req.body);
    const phone = normalizePhone(body.phone);
    if (!phone) throw badRequest('Nomor HP tidak valid');
    const email = body.email ? normalizeEmail(body.email) : null;
    if (body.email && !email) throw badRequest('Email tidak valid');
    const existingPhone = await prisma.customer.findUnique({
      where: { tenantId_phone: { tenantId: tenant.id, phone } },
    });
    if (existingPhone) throw conflict('Nomor HP sudah terdaftar di tenant ini', 'PHONE_TAKEN');
    if (email) {
      const existingEmail = await prisma.customer.findFirst({ where: { tenantId: tenant.id, email } });
      if (existingEmail) throw conflict('Email sudah terdaftar di tenant ini', 'EMAIL_TAKEN');
    }
    const passwordHash = await hashPassword(body.password);
    const customer = await prisma.customer.create({
      data: { tenantId: tenant.id, name: body.name, phone, email, passwordHash },
    });
    const accessToken = await createCustomerAccessToken(customer);
    const refreshToken = await createCustomerRefreshToken(customer);
    ok(res, { customer: serializeCustomer(customer), accessToken, refreshToken }, 201);
  })
);

storefrontRouter.post(
  '/auth/login',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const body = parse(
      z.object({ identifier: z.string().trim().min(3).max(160), password: z.string().min(1) }),
      req.body
    );
    const isEmail = body.identifier.includes('@');
    let customer = null;
    if (isEmail) {
      const email = normalizeEmail(body.identifier);
      if (email) customer = await prisma.customer.findFirst({ where: { tenantId: tenant.id, email } });
    } else {
      const phone = normalizePhone(body.identifier);
      if (phone) {
        customer = await prisma.customer.findUnique({
          where: { tenantId_phone: { tenantId: tenant.id, phone } },
        });
      }
    }
    if (!customer) throw unauthorized('Nomor HP/email atau password salah', 'INVALID_CREDENTIALS');
    if (customer.status !== 'ACTIVE') throw unauthorized('Akun tidak aktif');
    const valid = await verifyPassword(body.password, customer.passwordHash);
    if (!valid) throw unauthorized('Nomor HP/email atau password salah', 'INVALID_CREDENTIALS');
    const session = await prisma.customer.update({
      where: { id: customer.id, tenantId: tenant.id },
      data: { lastLoginAt: new Date(), loginSequence: { increment: 1 } },
    });
    const accessToken = await createCustomerAccessToken(session);
    const refreshToken = await createCustomerRefreshToken(session);
    ok(res, { customer: serializeCustomer(session), accessToken, refreshToken });
  })
);

storefrontRouter.post(
  '/auth/refresh',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const body = parse(z.object({ refreshToken: z.string().min(10) }), req.body);
    let claims;
    try {
      claims = await verifyCustomerToken(body.refreshToken, 'refresh');
    } catch {
      throw unauthorized('Refresh token tidak valid');
    }
    if (claims.tenantId !== tenant.id) throw notFound('Akun tidak ditemukan');
    const customer = await prisma.customer.findFirst({ where: activeCustomerSession(claims), select: { id: true, tenantId: true } });
    if (!customer) throw unauthorized('Sesi customer tidak aktif');
    const session = { ...customer, loginSequence: claims.loginSequence };
    const accessToken = await createCustomerAccessToken(session);
    const refreshToken = await createCustomerRefreshToken(session);
    ok(res, { accessToken, refreshToken });
  })
);

storefrontRouter.post(
  '/auth/logout',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const token = req.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!token) throw unauthorized();
    const claims = await verifyAnyToken(token).catch(() => { throw unauthorized('Token customer tidak valid'); });
    if (claims.kind !== 'customer' || !['access', 'refresh'].includes(claims.type)) throw unauthorized();
    if (claims.tenantId !== tenant.id) throw notFound('Akun tidak ditemukan');
    await prisma.customer.updateMany({
      where: activeCustomerSession(claims),
      data: { revokedThrough: claims.loginSequence },
    });
    ok(res, { loggedOut: true });
  })
);

storefrontRouter.get(
  '/auth/me',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const ctx = await requireCustomer(req);
    ok(res, {
      customer: serializeCustomer(ctx.customer),
      tenant: { id: tenant.id, name: tenant.name, slug: tenant.slug },
    });
  })
);

storefrontRouter.get(
  '/me/orders',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const ctx = await requireCustomer(req);
    const orders = await prisma.order.findMany({
      where: { tenantId: tenant.id, customerId: ctx.customer.id },
      include: {
        items: true,
        receipt: { select: { receiptNumber: true, generatedAt: true } },
        resiTracking: { select: { resiNumber: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    ok(
      res,
      orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        statusLabel: ORDER_STATUS_LABELS[order.status as OrderStatus] ?? order.status,
        subtotal: order.subtotal,
        jastipTotal: order.jastipTotal,
        grandTotal: order.grandTotal,
        failureReason: order.failureReason,
        createdAt: order.createdAt,
        items: order.items.map((item) => ({
          menuName: item.menuName,
          storeName: item.storeName,
          quantity: item.quantity,
          menuPrice: item.menuPrice,
          jastipFeePerItem: item.jastipFeePerItem,
          lineTotal: item.lineTotal,
        })),
        receiptNumber: order.receipt?.receiptNumber ?? null,
        resiNumber: order.resiTracking?.resiNumber ?? null,
      }))
    );
  })
);

storefrontRouter.get(
  '/me/orders/:id',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const ctx = await requireCustomer(req);
    const { id } = (req as RequestContext).params;
    const order = await prisma.order.findFirst({ where: { id, tenantId: tenant.id, customerId: ctx.customer.id } });
    if (!order) throw notFound('Order tidak ditemukan');
    const detail = await loadOrderDetail(tenant.id, order.id);
    if (!detail) throw notFound('Order tidak ditemukan');
    ok(res, await mapStorefrontOrder(detail, { receiptUrl: `/api/storefront/me/orders/${id}/receipt` }));
  })
);

storefrontRouter.get(
  '/me/orders/:id/receipt',
  asyncHandler(async (req, res) => {
    const tenant = tenantOf(req);
    const ctx = await requireCustomer(req);
    const { id } = (req as RequestContext).params;
    const order = await prisma.order.findFirst({
      where: { id, tenantId: tenant.id, customerId: ctx.customer.id },
      include: { receipt: true },
    });
    if (!order) throw notFound('Order tidak ditemukan');
    if (!order.receipt) throw notFound('Receipt belum diterbitkan');
    await sendReceiptFile(res, order.receipt);
  })
);

