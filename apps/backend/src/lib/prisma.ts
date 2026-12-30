import { PrismaClient } from '@prisma/client';

// One PrismaClient per process (invariant #8).
const globalForPrisma = globalThis as unknown as { __jastipPrisma?: PrismaClient };

export const prisma =
  globalForPrisma.__jastipPrisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.__jastipPrisma = prisma;
}
