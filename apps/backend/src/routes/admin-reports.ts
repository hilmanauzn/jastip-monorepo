import { Router, type Router as RouterType } from 'express';
import { hasPermission } from '@jastip/auth';
import { ORDER_STATUSES, TERMINAL_ORDER_STATUSES } from '@jastip/shared-types';
import { prisma } from '../lib/prisma';
import { isSqliteRuntime } from '../lib/json';
import { asyncHandler, badRequest, forbidden, ok, qStr } from '../lib/http';
import { requireMembership, type RequestContext, type StaffContext } from '../lib/context';

export const adminReportsRouter: RouterType = Router();
adminReportsRouter.use(requireMembership('ADMIN_JASTIPER'));

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DEFAULT_RANGE_DAYS = 30;
const TERMINAL = new Set<string>(TERMINAL_ORDER_STATUSES);

function staffOf(req: RequestContext): StaffContext {
  if (!req.staff) throw forbidden();
  if (!hasPermission(req.staff.membershipRole, 'report:read')) {
    throw forbidden('Tidak memiliki izin report:read');
  }
  return req.staff;
}

function parseDateOnly(value: string, label: string): { y: number; m: number; d: number } {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw badRequest(`${label} harus format YYYY-MM-DD`);
  const [y, m, d] = value.split('-').map(Number);
  const check = new Date(Date.UTC(y, m - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    throw badRequest(`${label} bukan tanggal valid`);
  }
  return { y, m, d };
}

function dateOnlyToUtcStart(date: { y: number; m: number; d: number }): Date {
  // 00:00 WIB = 17:00 UTC hari sebelumnya.
  return new Date(Date.UTC(date.y, date.m - 1, date.d) - WIB_OFFSET_MS);
}

function todayWib(): { y: number; m: number; d: number } {
  const shifted = new Date(Date.now() + WIB_OFFSET_MS);
  return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate() };
}

function shiftDays(parts: { y: number; m: number; d: number }, delta: number): { y: number; m: number; d: number } {
  const shifted = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + delta));
  return { y: shifted.getUTCFullYear(), m: shifted.getUTCMonth() + 1, d: shifted.getUTCDate() };
}

function formatDateParts(parts: { y: number; m: number; d: number }): string {
  return `${String(parts.y).padStart(4, '0')}-${String(parts.m).padStart(2, '0')}-${String(parts.d).padStart(2, '0')}`;
}

function parseRange(query: Record<string, string | string[] | undefined>): {
  fromStr: string;
  toStr: string;
  fromStart: Date;
  toEndExclusive: Date;
} {
  const fromParam = qStr(query.from);
  const toParam = qStr(query.to);
  const toParts = parseDateOnly(toParam ?? formatDateParts(todayWib()), 'to');
  const fromParts = parseDateOnly(fromParam ?? formatDateParts(shiftDays(toParts, -(DEFAULT_RANGE_DAYS - 1))), 'from');
  const fromStart = dateOnlyToUtcStart(fromParts);
  const toStart = dateOnlyToUtcStart(toParts);
  if (fromStart.getTime() > toStart.getTime()) throw badRequest('from tidak boleh setelah to');
  const toEndExclusive = new Date(toStart.getTime() + 24 * 60 * 60 * 1000);
  return {
    fromStr: formatDateParts(fromParts),
    toStr: formatDateParts(toParts),
    fromStart,
    toEndExclusive,
  };
}

interface AssignmentActivity {
  orderId: string;
  assigneeUserId: string;
  source: string;
  status: string;
  assignedAt: Date;
  releasedAt: Date | null;
  updatedAt: Date;
}

function latestActivity(a: AssignmentActivity): Date {
  let latest = a.assignedAt.getTime();
  if (a.releasedAt && a.releasedAt.getTime() > latest) latest = a.releasedAt.getTime();
  if (a.updatedAt.getTime() > latest) latest = a.updatedAt.getTime();
  return new Date(latest);
}

function summarizeAssignments(
  assignments: AssignmentActivity[],
  statusByOrderId: Map<string, string>,
  opts: { assigneeUserId?: string; source?: string }
): { completedOrders: number; activeOrders: number; lastActiveAt: Date | null } {
  const completed = new Set<string>();
  const active = new Set<string>();
  let lastActiveAt: Date | null = null;

  for (const assignment of assignments) {
    if (opts.assigneeUserId && assignment.assigneeUserId !== opts.assigneeUserId) continue;
    if (opts.source && assignment.source !== opts.source) continue;
    const orderStatus = statusByOrderId.get(assignment.orderId);
    if (!orderStatus) continue;

    if (orderStatus === 'COMPLETED' && assignment.status === 'COMPLETED') {
      completed.add(assignment.orderId);
    }
    if (!TERMINAL.has(orderStatus) && assignment.status === 'ACTIVE') {
      active.add(assignment.orderId);
    }
    const activity = latestActivity(assignment);
    if (!lastActiveAt || activity.getTime() > lastActiveAt.getTime()) lastActiveAt = activity;
  }

  return { completedOrders: completed.size, activeOrders: active.size, lastActiveAt };
}

adminReportsRouter.get(
  '/summary',
  asyncHandler(async (req, res) => {
    const staff = staffOf(req as RequestContext);
    const range = parseRange((req as RequestContext).query);

    const [orders, assignments, memberships] = await prisma.$transaction([
      prisma.order.findMany({
        where: { tenantId: staff.tenantId, createdAt: { gte: range.fromStart, lt: range.toEndExclusive } },
        select: { id: true, status: true, grandTotal: true, jastipTotal: true },
      }),
      prisma.assignment.findMany({
        where: {
          tenantId: staff.tenantId,
          order: {
            tenantId: staff.tenantId,
            createdAt: { gte: range.fromStart, lt: range.toEndExclusive },
          },
        },
        select: {
          orderId: true,
          assigneeUserId: true,
          source: true,
          status: true,
          assignedAt: true,
          releasedAt: true,
          updatedAt: true,
        },
      }),
      prisma.tenantMembership.findMany({
        where: { tenantId: staff.tenantId, role: 'RE_JASTIPER', status: 'ACTIVE' },
        select: { userId: true, user: { select: { id: true, name: true } } },
      }),
    ], isSqliteRuntime() ? undefined : { isolationLevel: 'RepeatableRead' });

    const byStatus: Record<string, number> = {};
    for (const status of ORDER_STATUSES) byStatus[status] = 0;
    const statusSet = new Set<string>(ORDER_STATUSES);
    let completedGrandTotal = 0;
    let completedJastipTotal = 0;
    const statusByOrderId = new Map<string, string>();

    for (const order of orders) {
      statusByOrderId.set(order.id, order.status);
      if (statusSet.has(order.status)) byStatus[order.status] += 1;
      if (order.status === 'COMPLETED') {
        completedGrandTotal += order.grandTotal;
        completedJastipTotal += order.jastipTotal;
      }
    }

    const rejastipers = memberships
      .map((membership) => {
        const summary = summarizeAssignments(assignments, statusByOrderId, {
          assigneeUserId: membership.userId,
        });
        return {
          userId: membership.userId,
          name: membership.user.name,
          completedOrders: summary.completedOrders,
          activeOrders: summary.activeOrders,
          lastActiveAt: summary.lastActiveAt,
        };
      })
      .sort((a, b) => b.completedOrders - a.completedOrders || a.name.localeCompare(b.name, 'id'));

    const selfSummary = summarizeAssignments(assignments, statusByOrderId, {
      assigneeUserId: staff.user.id,
      source: 'SELF',
    });

    ok(res, {
      range: {
        from: range.fromStr,
        to: range.toStr,
        timezone: 'Asia/Jakarta',
      },
      orders: {
        total: orders.length,
        byStatus,
        completedGrandTotal,
        completedJastipTotal,
      },
      rejastipers,
      self: selfSummary,
    });
  })
);
