import { PrismaClient, type Prisma } from '@prisma/client';
import { notFound } from './http';

// One PrismaClient per process (invariant #8).
const globalForPrisma = globalThis as unknown as { __jastipPrisma?: PrismaClient };

export const prisma =
  globalForPrisma.__jastipPrisma ??
  new PrismaClient();

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__jastipPrisma = prisma;
}

export async function lockOrder(tx: Prisma.TransactionClient, tenantId: string, id: string) {
  // Lock the tenant's order before reading state. SQLite also needs the write first.
  const { count } = await tx.order.updateMany({ where: { id, tenantId }, data: { updatedAt: new Date() } });
  if (count !== 1) throw notFound('Order tidak ditemukan');
}
