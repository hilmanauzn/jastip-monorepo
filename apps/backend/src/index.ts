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

app.set('trust proxy', 1);
ensureDirs();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(compression());
app.use(morgan(process.env.NODE_ENV === 'test' ? 'tiny' : 'combined'));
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

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.path} tidak ditemukan` },
  });
});

app.use(errorHandler);

const PORT = Number(process.env.PORT || 8080);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Jastip API berjalan di port ${PORT}`);
  });
}

export default app;
