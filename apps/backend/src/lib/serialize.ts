import { createHash } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { ORDER_STATUS_LABELS, type OrderStatus } from '@jastip/shared-types';
import { prisma } from './prisma';
import { fromJsonField } from './json';
import { signPrivateKey } from './upload';

type OrderWithRelations = Prisma.OrderGetPayload<{ include: typeof orderDetailInclude }>;
type RejastiperOrder = Prisma.OrderGetPayload<{ include: typeof rejastiperOrderDetailInclude }>;
type PaymentRow = Prisma.PaymentGetPayload<Record<string, never>>;
type ProofRow = Prisma.ProofOfPurchaseGetPayload<{
  include: { uploadedByUser: { select: { id: true; name: true; email: true } } };
}>;

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export const rejastiperOrderDetailInclude = {
  items: true,
  qrisAccount: true,
  customer: { select: { id: true, name: true, phone: true, email: true } },
  receipt: true,
  resiTracking: true,
  statusHistory: { orderBy: { createdAt: 'asc' }, select: { toStatus: true, createdAt: true } },
  assignments: {
    orderBy: { assignedAt: 'desc' },
    include: {
      assigneeUser: { select: { id: true, name: true, email: true, phone: true } },
      assignedByUser: { select: { id: true, name: true } },
    },
  },
  proofs: {
    orderBy: { createdAt: 'desc' },
    include: { uploadedByUser: { select: { id: true, name: true, email: true } } },
  },
} as const;

export const orderDetailInclude = {
  ...rejastiperOrderDetailInclude,
  statusHistory: { orderBy: { createdAt: 'asc' } },
  payments: { orderBy: { submittedAt: 'desc' } },
} as const;

export async function loadOrderDetail(tenantId: string, orderId: string): Promise<OrderWithRelations | null> {
  return prisma.order.findFirst({
    where: { id: orderId, tenantId },
    include: orderDetailInclude,
  });
}

export const orderListInclude = {
  items: true,
  customer: { select: { id: true, name: true, phone: true } },
  resiTracking: true,
  receipt: true,
  assignments: {
    where: { status: 'ACTIVE' },
    include: { assigneeUser: { select: { id: true, name: true, email: true } } },
  },
} as const;

async function mapPayment(payment: PaymentRow) {
  return {
    id: payment.id,
    amount: payment.amount,
    method: payment.method,
    status: payment.status,
    proofUrl: await signPrivateKey(payment.proofUrl),
    senderName: payment.senderName,
    customerNote: payment.customerNote,
    submittedAt: payment.submittedAt,
    verifiedAt: payment.verifiedAt,
    rejectedAt: payment.rejectedAt,
    rejectionReason: payment.rejectionReason,
  };
}

async function mapProof(proof: ProofRow) {
  return {
    id: proof.id,
    fileUrl: await signPrivateKey(proof.fileUrl),
    fileName: proof.fileName,
    mimeType: proof.mimeType,
    sizeBytes: proof.sizeBytes,
    note: proof.note,
    createdAt: proof.createdAt,
    uploadedBy: proof.uploadedByUser
      ? { id: proof.uploadedByUser.id, name: proof.uploadedByUser.name, email: proof.uploadedByUser.email }
      : null,
  };
}

export function mapOrderSummary(order: {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerNote?: string | null;
  status: string;
  subtotal: number;
  jastipTotal: number;
  grandTotal: number;
  failureReason?: string | null;
  createdAt: Date;
  readyAt?: Date | null;
  items?: Array<{ menuName: string; quantity: number; notes?: string | null }>;
  resiTracking?: { resiNumber: string } | null;
  assignments?: Array<{
    id: string;
    source: string;
    status: string;
    assigneeUser?: { id: string; name: string; email?: string } | null;
  }>;
  proofUploadedAt?: Date | null;
}) {
  const activeAssignment = order.assignments?.find((a) => a.status === 'ACTIVE') ?? null;
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    customerPhone: order.customerPhone,
    customerNote: order.customerNote ?? null,
    status: order.status,
    statusLabel: ORDER_STATUS_LABELS[order.status as OrderStatus] ?? order.status,
    subtotal: order.subtotal,
    jastipTotal: order.jastipTotal,
    grandTotal: order.grandTotal,
    failureReason: order.failureReason ?? null,
    createdAt: order.createdAt,
    readyAt: order.readyAt ?? null,
    proofUploadedAt: order.proofUploadedAt ?? null,
    itemCount: order.items?.length ?? 0,
    items: order.items?.map((i) => ({ menuName: i.menuName, quantity: i.quantity, notes: i.notes ?? null })) ?? [],
    resiNumber: order.resiTracking?.resiNumber ?? null,
    activeAssignment: activeAssignment
      ? {
          id: activeAssignment.id,
          source: activeAssignment.source,
          assignee: activeAssignment.assigneeUser
            ? { id: activeAssignment.assigneeUser.id, name: activeAssignment.assigneeUser.name }
            : null,
        }
      : null,
  };
}

export async function serializeOrderDetail(
  order: OrderWithRelations,
  opts: { receiptUrl?: string; includeAdminMeta?: boolean } = {}
) {
  const detail = await serializeOrderFields(order, opts);
  const payments = await Promise.all(order.payments.map(mapPayment));
  return {
    ...detail,
    payments,
    latestPayment: payments[0] ?? null,
    timeline: order.statusHistory.map((h) => ({
      id: h.id,
      fromStatus: h.fromStatus,
      toStatus: h.toStatus,
      actorRole: h.actorRole,
      note: h.note,
      metadata: fromJsonField(h.metadata),
      createdAt: h.createdAt,
    })),
  };
}

export async function serializeRejastiperOrderDetail(order: RejastiperOrder, opts: { receiptUrl?: string }) {
  return {
    ...await serializeOrderFields(order, opts),
    timeline: order.statusHistory.map(({ toStatus, createdAt }) => ({ toStatus, createdAt })),
  };
}

async function serializeOrderFields(order: RejastiperOrder, opts: { receiptUrl?: string }) {
  const proofs = await Promise.all(order.proofs.map(mapProof));
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    statusLabel: ORDER_STATUS_LABELS[order.status as OrderStatus] ?? order.status,
    customer: {
      id: order.customerId,
      name: order.customerName,
      phone: order.customerPhone,
      note: order.customerNote,
      account: order.customer ? { id: order.customer.id, email: order.customer.email } : null,
    },
    subtotal: order.subtotal,
    jastipTotal: order.jastipTotal,
    grandTotal: order.grandTotal,
    failureReason: order.failureReason,
    failedAt: order.failedAt,
    paidVerifiedAt: order.paidVerifiedAt,
    readyAt: order.readyAt,
    processingStartedAt: order.processingStartedAt,
    proofUploadedAt: order.proofUploadedAt,
    completedAt: order.completedAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    qris: {
      id: order.qrisAccount.id,
      label: order.qrisAccount.label,
      merchantName: order.qrisAccount.merchantName,
      qrisImageUrl: order.qrisAccount.qrisImageUrl,
    },
    items: order.items.map((item) => ({
      id: item.id,
      menuId: item.menuId,
      storeId: item.storeId,
      storeName: item.storeName,
      menuName: item.menuName,
      menuPrice: item.menuPrice,
      jastipFeePerItem: item.jastipFeePerItem,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
      notes: item.notes,
    })),
    receipt: order.receipt
      ? {
          receiptNumber: order.receipt.receiptNumber,
          generatedAt: order.receipt.generatedAt,
          fileName: order.receipt.fileName,
          mimeType: order.receipt.mimeType,
          url: opts.receiptUrl ?? null,
        }
      : null,
    resi: order.resiTracking
      ? {
          resiNumber: order.resiTracking.resiNumber,
          createdAt: order.resiTracking.createdAt,
        }
      : null,
    proofs,
    proofPrivacyWarning:
      'Bukti pembelian hanya untuk order ini. Jangan membagikan data customer lain.',
    assignments: order.assignments.map((assignment) => ({
      id: assignment.id,
      source: assignment.source,
      status: assignment.status,
      assignedAt: assignment.assignedAt,
      releasedAt: assignment.releasedAt,
      releaseReason: assignment.releaseReason,
      assignee: assignment.assigneeUser
        ? { id: assignment.assigneeUser.id, name: assignment.assigneeUser.name, email: assignment.assigneeUser.email }
        : null,
      assignedBy: assignment.assignedByUser
        ? { id: assignment.assignedByUser.id, name: assignment.assignedByUser.name }
        : null,
    })),
  };
}

export function safeJson(value: unknown): unknown {
  return fromJsonField(value);
}

export function serializeStaffUser(user: {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  platformRole: string;
  status: string;
  lastLoginAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}) {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    phone: user.phone ?? null,
    platformRole: user.platformRole,
    status: user.status,
    lastLoginAt: user.lastLoginAt ?? null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function serializeMembership(membership: {
  id: string;
  tenantId: string;
  userId: string;
  role: string;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  removedAt?: Date | null;
  user?: { id: string; name: string; email: string; phone?: string | null } | null;
  tenant?: { id: string; name: string; slug: string; status: string } | null;
}) {
  return {
    id: membership.id,
    tenantId: membership.tenantId,
    userId: membership.userId,
    role: membership.role,
    status: membership.status,
    createdAt: membership.createdAt,
    updatedAt: membership.updatedAt,
    removedAt: membership.removedAt ?? null,
    ...(membership.user
      ? {
          user: {
            id: membership.user.id,
            name: membership.user.name,
            email: membership.user.email,
            phone: membership.user.phone ?? null,
          },
        }
      : {}),
    ...(membership.tenant ? { tenant: membership.tenant } : {}),
  };
}
