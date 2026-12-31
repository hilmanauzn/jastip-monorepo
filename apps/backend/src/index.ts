import express, { type Express } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { authRouter } from './routes/auth';
import { superAdminRouter } from './routes/super-admin';
import { adminRouter } from './routes/admin';
import { adminReportsRouter } from './routes/admin-reports';
import { rejastiperRouter } from './routes/rejastiper';
import { storefrontRouter } from './routes/storefront';
import { errorHandler } from './lib/http';
import { prisma } from './lib/prisma';
import {
  assertPrivateSignature,
  assertStorageConfig,
  ensureDirs,
  publicDir,
  resolvePrivateFile,
  storageDriver,
} from './lib/upload';

if (process.env.NODE_ENV === 'production' && !process.env.JWT_SECRET) {
  throw new Error('JWT_SECRET wajib diisi di production');
}
assertStorageConfig();

const app: Express = express();

app.set('trust proxy', process.env.TRUST_PROXY?.trim() || false);
ensureDirs();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(compression());
app.use(morgan(':method :status :response-time ms'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

const baseDomain = (process.env.PLATFORM_BASE_DOMAIN || 'localhost').toLowerCase();
const configuredOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

function isAllowedOrigin(origin: string): boolean {
  if (configuredOrigins.includes(origin)) return true;
  try {
    const url = new URL(origin);
    const host = url.hostname.toLowerCase();
    if (host === 'localhost' || host === '127.0.0.1') return true;
    if (host === baseDomain || host.endsWith(`.${baseDomain}`)) return true;
    return false;
  } catch {
    return false;
  }
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      if (isAllowedOrigin(origin)) return callback(null, true);
      callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Tenant-Host', 'X-Forwarded-Host'],
  })
);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString(), storage: storageDriver() });
});

for (const file of ['seed-qris-demo.png', 'seed-qris-demo2.png']) {
  app.get(`/files/public/${file}`, (_req, res) => {
    res.sendFile(path.join(__dirname, '../fixtures', file));
  });
}

// Public stored files (logo, menu images, QRIS).
app.use('/files/public', express.static(publicDir(), { fallthrough: true, maxAge: '1h' }));

// Private files: only via short-lived signed URL produced by the API.
app.get('/api/files/private/*', (req, res, next) => {
  try {
    const params = req.params as Record<string, string>;
    const key = params[0] || '';
    const exp = typeof req.query.exp === 'string' ? req.query.exp : undefined;
    const sig = typeof req.query.sig === 'string' ? req.query.sig : undefined;
    assertPrivateSignature(key, exp, sig);
    const filePath = resolvePrivateFile(key);
    if (!existsSync(filePath)) {
      res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'File tidak ditemukan' } });
      return;
    }
    res.sendFile(filePath);
  } catch (error) {
    next(error);
  }
});

app.use('/api/auth', authRouter);
app.use('/api/super-admin', superAdminRouter);
app.use('/api/admin/reports', adminReportsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/rejastiper', rejastiperRouter);
app.use('/api/storefront', storefrontRouter);

app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: 'Route tidak ditemukan' },
  });
});

app.use(errorHandler);

const PORT = Number(process.env.PORT || 8080);

async function start() {
  if (process.env.NODE_ENV === 'production') {
    const [check] = await prisma.$queryRaw<Array<{ ready: boolean }>>`
      SELECT count(*) = 11 AS ready FROM pg_constraint
      WHERE convalidated AND connamespace = current_schema()::regnamespace
        AND conname IN ('orders_state_chk', 'payments_state_chk', 'assignments_state_chk',
          'orders_totals_chk', 'order_items_values_chk', 'payments_amount_positive_chk',
          'menus_price_nonneg_chk', 'menus_scope_check', 'tenants_slug_format_chk',
          'orders_pkey', 'payments_pkey')
    `;
    const [indexes] = await prisma.$queryRaw<Array<{ ready: boolean }>>`
      SELECT count(*) = 8 AS ready FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
      WHERE i.indisvalid AND i.indisunique AND i.indpred IS NOT NULL
        AND c.relnamespace = current_schema()::regnamespace
        AND c.relname IN ('assignments_one_active_per_order', 'payments_one_submitted_per_order',
          'payments_one_verified_per_order', 'tenant_memberships_one_active_admin_per_tenant',
          'qris_accounts_one_active_per_tenant', 'domains_one_primary_per_tenant',
          'payments_one_live_per_order', 'assignments_one_final_per_order')
    `;
    if (!check.ready || !indexes.ready) throw new Error('Skema platform belum siap');
    await prisma.user.findFirst({ select: { sessionVersion: true } });
    await prisma.customer.findFirst({ select: { loginSequence: true, revokedThrough: true } });
    await prisma.order.findFirst({ select: { checkoutAttemptHash: true, checkoutPayloadHash: true } });
    const [checkout] = await prisma.$queryRaw<Array<{ ready: boolean }>>`
      SELECT EXISTS (SELECT 1 FROM pg_index i JOIN pg_class c ON c.oid = i.indexrelid
        WHERE i.indisvalid AND i.indisunique AND i.indpred IS NULL
          AND i.indrelid = 'orders'::regclass AND c.relname = 'orders_checkout_attempt_hash_key') AS ready
    `;
    if (!checkout.ready) throw new Error('Indeks percobaan checkout belum siap');
  }
  app.listen(PORT, process.env.LISTEN_HOST || '0.0.0.0', () => {
    console.log(`Jastip API berjalan di port ${PORT}`);
  });
}

if (require.main === module) {
  start().catch(() => {
    console.error('Startup gagal: periksa koneksi dan skema database');
    process.exitCode = 1;
    return prisma.$disconnect();
  });
}

export default app;
