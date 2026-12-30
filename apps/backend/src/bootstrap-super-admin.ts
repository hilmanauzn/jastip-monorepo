import { readFileSync } from 'node:fs';
import { z } from 'zod';
import { hashPassword, normalizeEmail } from '@jastip/auth';
import { prisma } from './lib/prisma';

async function bootstrap() {
  if (process.argv[2] !== '--empty-platform' || process.stdin.isTTY) throw new Error();
  const input = z.object({
    email: z.string().trim().email(),
    name: z.string().trim().min(2).max(120),
    password: z.string().min(16).refine(value => Buffer.byteLength(value) <= 72),
  }).strict().parse(JSON.parse(readFileSync(0, 'utf8')));
  const email = normalizeEmail(input.email);
  if (!email) throw new Error();
  const passwordHash = await hashPassword(input.password);
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(74125, 1)`;
    if (await tx.user.count() || await tx.tenant.count()) throw new Error();
    await tx.user.create({
      data: { email, name: input.name, passwordHash, platformRole: 'SUPER_ADMIN', status: 'ACTIVE' },
    });
  });
  console.log('Super Admin pertama dibuat. Verifikasi login sebelum membuka trafik.');
}

bootstrap().catch(() => {
  console.error('Bootstrap gagal. Periksa input, target PostgreSQL dan kondisi platform kosong.');
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
