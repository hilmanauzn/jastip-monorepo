import { PrismaClient, type Prisma } from '@prisma/client';
import { badRequest, conflict, notFound } from './http';

// One PrismaClient per process (invariant #8).
const globalForPrisma = globalThis as unknown as { __jastipPrisma?: PrismaClient };

export const prisma =
  globalForPrisma.__jastipPrisma ??
  new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__jastipPrisma = prisma;
}

export async function lockAssignee(
  tx: Prisma.TransactionClient,
  tenantId: string,
  userId: string,
  role: 'ADMIN_JASTIPER' | 'RE_JASTIPER'
) {
  const data = { updatedAt: new Date() };
  const user = await tx.user.updateMany({ where: { id: userId, status: 'ACTIVE', platformRole: 'MEMBER' }, data });
  const membership = user.count && (await tx.tenantMembership.updateMany({
    where: { tenantId, userId, role, status: 'ACTIVE' }, data,
  })).count;
  if (!membership) {
    const message = 'Pelaksana tidak aktif di tenant ini';
    if (role === 'RE_JASTIPER') throw badRequest(message, 'ASSIGNEE_INACTIVE');
    throw conflict(message, 'ASSIGNEE_INACTIVE');
  }
  return tx.tenantMembership.findUniqueOrThrow({
    where: { tenantId_userId: { tenantId, userId } },
    select: { user: { select: { name: true } } },
  });
}

export async function lockMemberAccount(tx: Prisma.TransactionClient, userId: string) {
  const { count } = await tx.user.updateMany({
    where: { id: userId, platformRole: 'MEMBER' }, data: { updatedAt: new Date() },
  });
  if (!count) {
    if (!await tx.user.findUnique({ where: { id: userId }, select: { id: true } })) throw notFound('User tidak ditemukan');
    throw conflict('Super Admin tidak dapat menjadi anggota tenant');
  }
}

export async function changeMembershipStatus(
  where: { id: string; tenantId: string; role?: 'RE_JASTIPER' },
  status: 'ACTIVE' | 'SUSPENDED' | 'REMOVED'
) {
  return prisma.$transaction(async (tx) => {
    const member = await tx.tenantMembership.findFirst({ where, select: { userId: true } });
    if (!member) throw notFound('Membership tidak ditemukan');
    if (status === 'ACTIVE') {
      await lockMemberAccount(tx, member.userId);
    } else {
      await tx.user.update({ where: { id: member.userId }, data: { sessionVersion: { increment: 1 } } });
    }
    const { count } = await tx.tenantMembership.updateMany({
      where, data: { status, removedAt: status === 'REMOVED' ? new Date() : null },
    });
    if (!count) throw notFound('Membership tidak ditemukan');
    const membership = await tx.tenantMembership.findUniqueOrThrow({
      where: { id: where.id, tenantId: where.tenantId },
      include: { user: { select: { id: true, name: true, email: true, phone: true } } },
    });
    if (status !== 'ACTIVE') {
      const active = await tx.assignment.findFirst({
        where: { tenantId: where.tenantId, assigneeUserId: membership.userId, status: 'ACTIVE' },
        select: { id: true },
      });
      if (active) throw conflict('Membership masih memiliki assignment aktif', 'ACTIVE_ASSIGNMENTS');
    }
    return membership;
  });
}

export async function lockOrder(tx: Prisma.TransactionClient, tenantId: string, id: string) {
  // Lock the tenant's order before reading state. SQLite also needs the write first.
  const { count } = await tx.order.updateMany({ where: { id, tenantId }, data: { updatedAt: new Date() } });
  if (count !== 1) throw notFound('Order tidak ditemukan');
}
