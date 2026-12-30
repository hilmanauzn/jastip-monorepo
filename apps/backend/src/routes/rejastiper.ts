import { Router, type Router as RouterType } from 'express';
import type { Prisma } from '@prisma/client';
import { lockAssignee, lockOrder, prisma } from '../lib/prisma';
import { AppError, asyncHandler, conflict, forbidden, notFound, ok } from '../lib/http';
import { requireMembership, type RequestContext, type StaffContext } from '../lib/context';
import { assertAllowedImage, extractSingleFile, parseUpload, readPrivateFile, withPrivateFile } from '../lib/upload';
import { loadOrderDetail, mapOrderSummary, orderDetailInclude, orderListInclude, serializeOrderDetail } from '../lib/serialize';

export const rejastiperRouter: RouterType = Router();
rejastiperRouter.use(requireMembership('RE_JASTIPER'));

function staffOf(req: RequestContext): StaffContext {
  if (!req.staff) throw forbidden();
  return req.staff;
}

async function inTx<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  return prisma.$transaction(fn, { timeout: 15000 });
}

async function addHistory(
  tx: Prisma.TransactionClient,
  data: {
    tenantId: string;
    orderId: string;
    fromStatus: string;
    toStatus: string;
    actorUserId: string;
    note: string;
  }
): Promise<void> {
  await tx.orderStatusHistory.create({
    data: {
      tenantId: data.tenantId,
      orderId: data.orderId,
      fromStatus: data.fromStatus,
      toStatus: data.toStatus,
      actorRole: 'RE_JASTIPER',
      actorUserId: data.actorUserId,
      note: data.note,
    },
  });
}

rejastiperRouter.get(
  '/dashboard/summary',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const poolWhere: Prisma.OrderWhereInput = {
      tenantId: staff.tenantId,
      status: 'READY_TO_PROCESS',
      assignments: { none: { status: 'ACTIVE' } },
    };
    const [poolCount, activeMine, completedMine] = await Promise.all([
      staff.tenant.allowPoolClaim ? prisma.order.count({ where: poolWhere }) : Promise.resolve(0),
      prisma.assignment.count({
        where: { tenantId: staff.tenantId, assigneeUserId: staff.user.id, status: 'ACTIVE' },
      }),
      prisma.assignment.count({
        where: { tenantId: staff.tenantId, assigneeUserId: staff.user.id, status: 'COMPLETED' },
      }),
    ]);
    ok(res, {
      tenant: {
        id: staff.tenant.id,
        name: staff.tenant.name,
        slug: staff.tenant.slug,
        allowPoolClaim: staff.tenant.allowPoolClaim,
        allowManualAssign: staff.tenant.allowManualAssign,
      },
      counts: { pool: poolCount, activeOrders: activeMine, completedOrders: completedMine },
      poolEnabled: staff.tenant.allowPoolClaim,
    });
  })
);

rejastiperRouter.get(
  '/pool',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    if (!staff.tenant.allowPoolClaim) {
      throw forbidden('Pool klaim tidak diaktifkan untuk tenant ini', 'POOL_DISABLED');
    }
    const orders = await prisma.order.findMany({
      where: {
        tenantId: staff.tenantId,
        status: 'READY_TO_PROCESS',
        assignments: { none: { status: 'ACTIVE' } },
      },
      include: {
        items: { select: { menuName: true, quantity: true, notes: true } },
        resiTracking: { select: { resiNumber: true } },
      },
      orderBy: { readyAt: 'asc' },
    });
    ok(
      res,
      orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        items: order.items,
        itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
        customerNote: order.customerNote,
        resiNumber: order.resiTracking?.resiNumber ?? null,
        readyAt: order.readyAt,
        createdAt: order.createdAt,
      }))
    );
  })
);

rejastiperRouter.post(
  '/pool/:orderId/claim',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { orderId } = (req as RequestContext).params;

    const detail = await inTx(async (tx) => {
      await lockAssignee(tx, staff.tenantId, staff.user.id, 'RE_JASTIPER');
      await lockOrder(tx, staff.tenantId, orderId);
      const order = await tx.order.findFirst({ where: { id: orderId, tenantId: staff.tenantId } });
      if (!order) throw notFound('Order tidak ditemukan');
      if (!staff.tenant.allowPoolClaim) {
        throw forbidden('Pool klaim tidak diaktifkan untuk tenant ini', 'POOL_DISABLED');
      }
      if (order.status !== 'READY_TO_PROCESS') {
        throw conflict('Order tidak tersedia untuk diklaim', 'ORDER_INVALID_STATUS');
      }
      const active = await tx.assignment.findFirst({
        where: { orderId: order.id, tenantId: staff.tenantId, status: 'ACTIVE' },
      });
      if (active) throw conflict('Order sudah diklaim Re-Jastiper lain', 'ORDER_ALREADY_CLAIMED');

      await tx.assignment.create({
        data: {
          tenantId: staff.tenantId,
          orderId: order.id,
          assigneeUserId: staff.user.id,
          assignedByUserId: staff.user.id,
          source: 'POOL_CLAIM',
          status: 'ACTIVE',
        },
      });
      await addHistory(tx, {
        tenantId: staff.tenantId,
        orderId: order.id,
        fromStatus: 'READY_TO_PROCESS',
        toStatus: 'READY_TO_PROCESS',
        actorUserId: staff.user.id,
        note: 'Order diklaim dari pool',
      });
      const updated = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!updated) throw notFound();
      return updated;
    });
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/rejastiper/orders/${orderId}/receipt` }), 201);
  })
);

rejastiperRouter.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const statusFilter = typeof (req as RequestContext).query.status === 'string'
      ? (req as RequestContext).query.status as string
      : undefined;
    const orders = await prisma.order.findMany({
      where: {
        tenantId: staff.tenantId,
        ...(statusFilter ? { status: statusFilter } : {}),
        assignments: {
          some: {
            assigneeUserId: staff.user.id,
            status: { in: ['ACTIVE', 'COMPLETED'] },
          },
        },
      },
      include: orderListInclude,
      orderBy: { createdAt: 'desc' },
    });
    ok(res, orders.map((order) => mapOrderSummary(order)));
  })
);

rejastiperRouter.get(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const visible = await prisma.order.findFirst({
      where: {
        id,
        tenantId: staff.tenantId,
        assignments: {
          some: { assigneeUserId: staff.user.id, status: { in: ['ACTIVE', 'COMPLETED'] } },
        },
      },
      select: { id: true },
    });
    if (!visible) throw notFound('Order tidak ditemukan');
    const detail = await loadOrderDetail(staff.tenantId, id);
    if (!detail) throw notFound('Order tidak ditemukan');
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/rejastiper/orders/${id}/receipt` }));
  })
);

rejastiperRouter.post(
  '/orders/:id/start',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const detail = await inTx(async (tx) => {
      await lockAssignee(tx, staff.tenantId, staff.user.id, 'RE_JASTIPER');
      await lockOrder(tx, staff.tenantId, id);
      const order = await tx.order.findFirst({ where: { id, tenantId: staff.tenantId } });
      if (!order) throw notFound('Order tidak ditemukan');
      if (order.status !== 'READY_TO_PROCESS') {
        throw conflict('Order harus berstatus Siap Diproses', 'ORDER_INVALID_STATUS');
      }
      const active = await tx.assignment.findFirst({
        where: { orderId: order.id, tenantId: staff.tenantId, status: 'ACTIVE' },
      });
      if (!active) throw notFound('Order tidak di-assign ke Anda');
      if (active.assigneeUserId !== staff.user.id) {
        throw forbidden('Order di-assign ke Re-Jastiper lain');
      }
      const now = new Date();
      await tx.order.update({
        where: { id: order.id },
        data: { status: 'IN_PROCESS', processingStartedAt: now },
      });
      await addHistory(tx, {
        tenantId: staff.tenantId,
        orderId: order.id,
        fromStatus: 'READY_TO_PROCESS',
        toStatus: 'IN_PROCESS',
        actorUserId: staff.user.id,
        note: 'Re-Jastiper mulai memproses order',
      });
      const updated = await tx.order.findFirst({
        where: { id: order.id, tenantId: staff.tenantId },
        include: orderDetailInclude,
      });
      if (!updated) throw notFound();
      return updated;
    });
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/rejastiper/orders/${id}/receipt` }));
  })
);

rejastiperRouter.post(
  '/orders/:id/proof-of-purchase',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const parsed = await parseUpload(req as RequestContext);
    const upload = extractSingleFile(parsed, 'proof') || extractSingleFile(parsed, 'file');
    const { file, mimeType, ext } = assertAllowedImage(upload, { allowPdf: true, label: 'Bukti pembelian' });
    const note = (parsed.fields.note || '').trim() || null;

    const detail = await withPrivateFile(staff.tenantId, id, 'proofs', async (tx, save) => {
      await lockAssignee(tx, staff.tenantId, staff.user.id, 'RE_JASTIPER');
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
      const fileUrl = await save(file.data, ext);
      await tx.proofOfPurchase.create({
        data: {
          tenantId: staff.tenantId,
          orderId: order.id,
          uploadedByUserId: staff.user.id,
          fileUrl,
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
    ok(res, await serializeOrderDetail(detail, { receiptUrl: `/api/rejastiper/orders/${id}/receipt` }), 201);
  })
);

rejastiperRouter.get(
  '/orders/:id/receipt',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const { id } = (req as RequestContext).params;
    const visible = await prisma.order.findFirst({
      where: {
        id,
        tenantId: staff.tenantId,
        assignments: {
          some: { assigneeUserId: staff.user.id, status: { in: ['ACTIVE', 'COMPLETED'] } },
        },
      },
      select: { id: true },
    });
    if (!visible) throw notFound('Order tidak ditemukan');
    const receipt = await prisma.receipt.findFirst({ where: { orderId: id, tenantId: staff.tenantId } });
    if (!receipt) throw notFound('Receipt belum diterbitkan');
    const buffer = await readPrivateFile(receipt.fileUrl);
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', `inline; filename="${receipt.fileName}"`);
    res.send(buffer);
  })
);

