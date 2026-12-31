import { spawn } from 'node:child_process';
import { createHmac, randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { request as httpRequest } from 'node:http';
import path from 'node:path';
import {
  ROOT,
  appDir,
  binPath,
  run,
  firstError,
  freePort,
  http,
  waitForHttp,
  delay,
  stopChild,
} from '../lib.mjs';

const SHARED_DIR = path.join(ROOT, 'packages/shared-types');
const REAL_SCHEMA = path.join(SHARED_DIR, 'prisma', 'schema.prisma');
const TEMP_SCHEMA = path.join(SHARED_DIR, 'prisma', '.harness-schema.prisma');
const BACKEND_DIR = appDir('backend');

const SUPER_EMAIL = 'superadmin@jastip.test';
const DEMO_ADMIN_EMAIL = 'admin@demo.com';
const REJ_EMAIL = 'rejastiper@demo.com';
const DEMO_PASSWORD = 'password123';
const HARNESS_PASSWORD = 'harness123';

const PNG_BYTES = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xde, 0x00, 0x00, 0x00, 0x0c, 0x49, 0x44, 0x41, 0x54, 0x08, 0xd7, 0x63, 0xf8, 0xcf, 0xc0, 0x00,
  0x00, 0x03, 0x01, 0x01, 0x00, 0x18, 0xdd, 0x8d, 0xb0, 0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e,
  0x44, 0xae, 0x42, 0x60, 0x82,
]);

function malformedPdf(pageCount) {
  const pages = Array.from({ length: pageCount }, (_, index) => index + 3);
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pageCount} /Kids [${pages.map(id => `${id} 0 R`).join(' ')}] >>`,
    ...pages.map(id => `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 200 200] /Resources << >> /Contents ${id + pageCount} 0 R >>`),
    ...pages.map(id => {
      const stream = id === pages.at(-1) ? 'q (broken string' : '0 0 10 10 re f';
      return `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`;
    }),
  ];
  let pdf = '%PDF-1.4\n';
  const offsets = objects.map((object, index) => {
    const offset = pdf.length;
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return `${String(offset).padStart(10, '0')} 00000 n \n`;
  });
  const xref = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.join('')}`;
  return Buffer.from(`${pdf}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
}

const emptyPng = Buffer.concat([PNG_BYTES.subarray(0, 33), Buffer.from('0000000849444154789c030000000001480689d2', 'hex'), PNG_BYTES.subarray(-12)]);

function pngBlob() {
  return new Blob([PNG_BYTES], { type: 'image/png' });
}

function snippet(res) {
  if (!res || res.status === 0) return res?.error ? `(${res.error})` : '';
  if (res.json && typeof res.json === 'object') {
    const msg = res.json.error?.message || res.json.error;
    if (msg) return `(${String(msg).slice(0, 140)})`;
  }
  return res.text ? `(${res.text.replace(/\s+/g, ' ').slice(0, 140)})` : '';
}

function expectStatus(res, expected, label = '') {
  const allowed = Array.isArray(expected) ? expected : [expected];
  if (allowed.includes(res.status)) return { ok: true };
  const got = res.status === 0 ? 'no response' : `HTTP ${res.status}`;
  const prefix = label ? `${label}: ` : '';
  return { ok: false, detail: `${prefix}expected ${allowed.join('/')}, got ${got} ${snippet(res)}`.trim() };
}

function need(value, what) {
  if (value === undefined || value === null || value === '') throw new Error(`prerequisite missing: ${what}`);
  return value;
}

class Backend {
  constructor({ bin, env, baseUrl }) {
    this.bin = bin;
    this.env = env;
    this.baseUrl = baseUrl;
    this.child = null;
    this.logs = '';
    this.restarts = 0;
  }

  get alive() {
    return Boolean(this.child) && this.child.exitCode === null && this.child.signalCode === null;
  }

  async start() {
    this.logs = '';
    const clock = `const now = Date.now;
      let offset = 0;
      Date.now = () => now() + offset;
      process.on('message', ms => { offset = ms; process.send('clock'); });`;
    this.child = spawn(this.bin, ['--import', `data:text/javascript,${encodeURIComponent(clock)}`, 'src/index.ts'], {
      cwd: BACKEND_DIR,
      env: { ...process.env, ...this.env },
      stdio: ['ignore', 'pipe', 'pipe', 'ipc'],
      detached: process.platform !== 'win32',
    });
    const collect = (d) => {
      this.logs = (this.logs + d).slice(-8000);
    };
    this.child.stdout.on('data', collect);
    this.child.stderr.on('data', collect);
    const healthy = await waitForHttp(`${this.baseUrl}/health`, 25_000);
    if (!healthy) return false;
    await delay(150);
    return this.alive;
  }

  async ensureRunning() {
    if (this.alive) return true;
    this.restarts++;
    return this.start();
  }

  async stop() {
    await stopChild(this.child);
    this.child = null;
  }

  crashLine() {
    const lines = this.logs
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    const marker = /TypeError|PrismaClient\w*Error|Invalid|Error:|Unhandled|rejection|Error \[/i;
    let errorIdx = -1;
    for (let i = lines.length - 1; i >= 0; i--) {
      if (marker.test(lines[i])) {
        errorIdx = i;
        break;
      }
    }
    if (errorIdx === -1) return lines.slice(-2).join(' | ').slice(0, 500) || 'no log output';
    const detail = lines
      .slice(errorIdx + 1)
      .find((l) => /Argument|Missing|Unknown|Required|Expected|Invariant|does not exist|Cannot/i.test(l));
    return [lines[errorIdx], detail].filter(Boolean).join(' | ').slice(0, 500);
  }
}

export async function runApi(reporter, { keep = false } = {}) {
  const sharedDist = path.join(SHARED_DIR, 'dist', 'index.js');
  const authDist = path.join(ROOT, 'packages', 'auth', 'dist', 'index.js');
  if (!existsSync(sharedDist) || !existsSync(authDist)) {
    reporter.fail('api layer', 'shared packages not built — run the build layer first');
    return;
  }

  const prismaBin = binPath('prisma', SHARED_DIR, BACKEND_DIR);
  const tsxShared = binPath('tsx', SHARED_DIR);
  const tsxBackend = binPath('tsx', BACKEND_DIR);

  const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'jastip-harness-'));
  const dbUrl = `file:${path.join(tmpDir, 'harness.db')}`;
  const uploadDir = path.join(tmpDir, 'uploads');
  let tempClientTouched = false;

  const cleanup = async () => {
    if (tempClientTouched || existsSync(TEMP_SCHEMA)) {
      const restored = await run(prismaBin, ['generate', '--schema', REAL_SCHEMA], {
        cwd: SHARED_DIR,
        timeout: 90_000,
        env: { DATABASE_URL: process.env.DATABASE_URL || 'postgresql://harness:harness@localhost:5432/harness' },
      });
      if (restored.code !== 0) reporter.fail('api: restore PostgreSQL Prisma client', firstError(restored));
      tempClientTouched = false;
    }
    rmSync(TEMP_SCHEMA, { force: true });
    if (!keep) rmSync(tmpDir, { recursive: true, force: true });
  };

  try {
    const schema = readFileSync(REAL_SCHEMA, 'utf8');
    if (!/provider\s*=\s*"postgresql"/.test(schema)) {
      reporter.fail('api: prepare harness schema', 'provider = "postgresql" not found in packages/shared-types/prisma/schema.prisma');
      return;
    }
    const sqliteSchema = schema
      .replace(/provider\s*=\s*"postgresql"/, 'provider = "sqlite"')
      // Prisma 5 SQLite tidak mendukung Json; harness memakai String JSON.
      .replace(/\bJson\?/g, 'String?')
      .replace(/\bJson\b/g, 'String');
    writeFileSync(TEMP_SCHEMA, sqliteSchema);
    tempClientTouched = true;
    const schemaEnv = { DATABASE_URL: dbUrl, PLATFORM_BASE_DOMAIN: 'localhost' };

    const push = await run(
      prismaBin,
      ['db', 'push', '--schema', TEMP_SCHEMA, '--force-reset', '--skip-generate', '--accept-data-loss'],
      { cwd: SHARED_DIR, env: schemaEnv, timeout: 120_000 }
    );
    if (push.code !== 0) {
      reporter.fail('api: push schema ke SQLite sementara', firstError(push));
      return;
    }

    const generate = await run(prismaBin, ['generate', '--schema', TEMP_SCHEMA], {
      cwd: SHARED_DIR,
      env: schemaEnv,
      timeout: 120_000,
    });
    if (generate.code !== 0) {
      reporter.fail('api: generate Prisma client (SQLite)', firstError(generate));
      return;
    }

    const seed = await run(tsxShared, ['prisma/seed.ts'], { cwd: SHARED_DIR, env: schemaEnv, timeout: 120_000 });
    if (seed.code !== 0) {
      reporter.fail('api: seed database uji', firstError(seed));
      return;
    }

    const port = await freePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const backend = new Backend({
      bin: tsxBackend,
      baseUrl,
      env: {
        DATABASE_URL: dbUrl,
        JWT_SECRET: 'harness-secret-change-me',
        CORS_ORIGIN: 'http://localhost:3000,http://localhost:4001',
        PLATFORM_BASE_DOMAIN: 'localhost',
        PORT: String(port),
        NODE_ENV: 'test',
        LISTEN_HOST: '127.0.0.1',
        TRUST_PROXY: '127.0.0.1',
        STORAGE_DRIVER: 'local',
        UPLOAD_DIR: uploadDir,
        NEXT_PUBLIC_API_URL: baseUrl,
      },
    });

    const request = async (method, pathname, opts = {}) => {
      const headers = { ...(opts.headers || {}) };
      if (opts.token) headers.Authorization = `Bearer ${opts.token}`;
      let body;
      if (opts.form) {
        body = opts.form;
      } else if (opts.body !== undefined) {
        headers['Content-Type'] = 'application/json';
        body = JSON.stringify(opts.body);
      }
      try {
        const res = await fetch(baseUrl + pathname, {
          method,
          headers,
          body,
          signal: AbortSignal.timeout(opts.timeout || 8000),
        });
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('application/json')) {
          const json = await res.json().catch(() => undefined);
          return { status: res.status, json, text: '', contentType };
        }
        const buf = Buffer.from(await res.arrayBuffer());
        return { status: res.status, json: undefined, text: buf.toString('utf8'), buffer: buf, contentType };
      } catch (error) {
        return { status: 0, error: error?.message || String(error), text: '', json: undefined };
      }
    };

    const login = async (email, password) => {
      const res = await request('POST', '/api/auth/login', { body: { email, password } });
      return { res, data: res.json?.data || {} };
    };

    const SF = (slug) => ({ 'X-Tenant-Host': `${slug}.localhost` });
    const ctx = {};
    const tests = [];
    const test = (name, fn) => tests.push({ name, fn });

    // ── health & auth ─────────────────────────────────────────────
    test('health: GET /health → 200 ok + storage driver', async () => {
      const res = await request('GET', '/health');
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      return { ok: res.json?.status === 'ok' && res.json?.storage === 'local', detail: `storage=${res.json?.storage}` };
    });

    test('GET: body null atau JSON rusak → 400 tanpa membocorkan isi body', async () => {
      for (const pathname of ['/api/admin/orders/test', '/api/storefront/orders/test', '/api/admin/reports/summary']) {
        for (const body of ['null', '{"invalid":']) {
          const result = await new Promise((resolve, reject) => {
            const req = httpRequest(baseUrl + pathname, {
              headers: { ...SF('demo'), 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) },
            }, (res) => {
              let text = '';
              res.setEncoding('utf8');
              res.on('data', (chunk) => { text += chunk; });
              res.on('error', reject);
              res.on('end', () => resolve({ status: res.statusCode, text }));
            });
            req.on('error', reject);
            req.setTimeout(8000, () => req.destroy(new Error('Timeout GET JSON')));
            req.end(body);
          });
          const payload = JSON.parse(result.text);
          if (result.status !== 400 || payload.success !== false || payload.error?.code !== 'VALIDATION_ERROR' ||
              !payload.error.message || result.text.includes('invalid')) {
            return { ok: false, detail: `${pathname}: HTTP ${result.status}, ${payload.error?.code}` };
          }
        }
      }
      return { ok: true };
    });

    test('auth: password salah ditolak 401', async () => {
      const res = await request('POST', '/api/auth/login', { body: { email: SUPER_EMAIL, password: 'wrong' } });
      return expectStatus(res, 401);
    });

    test('auth: route staff anonim ditolak 401/403', async () => {
      for (const [method, p] of [
        ['GET', '/api/admin/tenant'],
        ['GET', '/api/super-admin/tenants'],
        ['GET', '/api/rejastiper/dashboard/summary'],
        ['POST', '/api/admin/orders/x/ready'],
      ]) {
        const res = await request(method, p);
        const st = expectStatus(res, [401, 403], p);
        if (!st.ok) return st;
      }
      return { ok: true };
    });

    test('storefront: host tanpa tenant → 404 TENANT_NOT_FOUND', async () => {
      const res = await request('GET', '/api/storefront/context');
      const st = expectStatus(res, 404);
      if (!st.ok) return st;
      return { ok: res.json?.error?.code === 'TENANT_NOT_FOUND', detail: snippet(res) };
    });

    test('auth: super admin login → token platform, tanpa activeTenantId', async () => {
      const { res, data } = await login(SUPER_EMAIL, DEMO_PASSWORD);
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      ctx.super = { token: data.accessToken, refresh: data.refreshToken, user: data.user };
      const ok = Boolean(data.accessToken && data.refreshToken) && data.user?.platformRole === 'SUPER_ADMIN' && data.activeContext?.activeTenantId === null;
      const me = await request('GET', '/api/auth/me', { token: data.accessToken });
      const stMe = expectStatus(me, 200);
      if (!stMe.ok) return stMe;
      const noHash = !JSON.stringify(me.json).includes('passwordHash');
      return { ok: ok && noHash, detail: ok && noHash ? '' : snippet(me) };
    });

    test('auth: refresh menghasilkan access token valid', async () => {
      const refresh = need(ctx.super?.refresh, 'super refresh token');
      const res = await request('POST', '/api/auth/refresh', { body: { refreshToken: refresh } });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const token = res.json?.data?.accessToken;
      if (!token) return { ok: false, detail: 'accessToken hilang' };
      return expectStatus(await request('GET', '/api/auth/me', { token }), 200);
    });

    test('auth: admin demo login → ADMIN_JASTIPER tenant demo', async () => {
      const { res, data } = await login(DEMO_ADMIN_EMAIL, DEMO_PASSWORD);
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      ctx.demoAdmin = { token: data.accessToken, userId: data.user?.id };
      const ok = data.activeContext?.membershipRole === 'ADMIN_JASTIPER' && data.activeContext?.tenantSlug === 'demo';
      return { ok, detail: ok ? '' : JSON.stringify(data.activeContext || {}) };
    });

    test('auth: re-jastiper multi-tenant → pilih tenant & pindah tenant', async () => {
      const { res, data } = await login(REJ_EMAIL, DEMO_PASSWORD);
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const okReq = data.requiresTenantSelection === true && Boolean(data.selectionToken) && (data.memberships || []).length === 2;
      if (!okReq) return { ok: false, detail: `requires=${data.requiresTenantSelection}, memberships=${(data.memberships || []).length}` };
      const demoM = data.memberships.find((m) => m.tenant?.slug === 'demo');
      const twoM = data.memberships.find((m) => m.tenant?.slug === 'demo-2');
      const sel = await request('POST', '/api/auth/select-tenant', { token: data.selectionToken, body: { tenantId: demoM.tenantId } });
      const stSel = expectStatus(sel, 200);
      if (!stSel.ok) return stSel;
      ctx.rejDemo = { token: sel.json.data.accessToken, membershipId: demoM.id, userId: demoM.userId,
        tenantId: demoM.tenantId, selection: data.selectionToken, refresh: sel.json.data.refreshToken };
      const switchRes = await request('POST', '/api/auth/select-tenant', { token: ctx.rejDemo.token, body: { tenantId: twoM.tenantId } });
      const stSwitch = expectStatus(switchRes, 200);
      if (!stSwitch.ok) return stSwitch;
      ctx.rejTwo = { token: switchRes.json.data.accessToken };
      const okRole = sel.json.data.activeContext?.membershipRole === 'RE_JASTIPER' && switchRes.json.data.activeContext?.tenantSlug === 'demo-2';
      return { ok: okRole, detail: okRole ? '' : JSON.stringify(sel.json.data.activeContext) };
    });

    // ── Super Admin tenants/domains ──────────────────────────────
    test('super-admin: tenant create + domain platform PENDING', async () => {
      const token = need(ctx.super?.token, 'super token');
      const a = await request('POST', '/api/super-admin/tenants', { token, body: { name: 'Harness A', slug: 'harness-a', description: 'Tenant uji A' } });
      const stA = expectStatus(a, 201, 'tenant A');
      if (!stA.ok) return stA;
      const b = await request('POST', '/api/super-admin/tenants', { token, body: { name: 'Harness B', slug: 'harness-b' } });
      const stB = expectStatus(b, 201, 'tenant B');
      if (!stB.ok) return stB;
      ctx.tenantA = a.json.data.id;
      ctx.tenantB = b.json.data.id;
      const domainA = a.json.data.domains?.[0];
      const ok = domainA?.hostname === 'harness-a.localhost' && domainA?.status === 'PENDING' && a.json.data.status === 'ONBOARDING' && domainA?.isPrimary === true;
      return { ok, detail: ok ? '' : JSON.stringify(domainA) };
    });

    test('super-admin: slug terlarang / invalid / duplikat ditolak', async () => {
      const token = need(ctx.super?.token, 'super token');
      const bad1 = await request('POST', '/api/super-admin/tenants', { token, body: { name: 'Admin', slug: 'admin' } });
      const bad2 = await request('POST', '/api/super-admin/tenants', { token, body: { name: 'Invalid', slug: 'Bad Slug!' } });
      const bad3 = await request('POST', '/api/super-admin/tenants', { token, body: { name: 'Dup', slug: 'harness-a' } });
      const st1 = expectStatus(bad1, 400);
      const st2 = expectStatus(bad2, 400);
      const st3 = expectStatus(bad3, 409);
      return st1.ok && st2.ok && st3.ok ? { ok: true } : { ok: false, detail: `${bad1.status}/${bad2.status}/${bad3.status}` };
    });

    test('storefront: tenant ONBOARDING tidak dilayani (404)', async () => {
      const res = await request('GET', '/api/storefront/context', { headers: SF('harness-a') });
      return expectStatus(res, 404);
    });

    test('super-admin: activate tenant mengaktifkan domain; domain API', async () => {
      const token = need(ctx.super?.token, 'super token');
      for (const id of [need(ctx.tenantA, 'tenantA'), need(ctx.tenantB, 'tenantB')]) {
        const res = await request('POST', `/api/super-admin/tenants/${id}/activate`, { token });
        const st = expectStatus(res, 200);
        if (!st.ok) return st;
        const domain = res.json.data.domains.find((d) => d.isPrimary);
        if (domain?.status !== 'ACTIVE') return { ok: false, detail: `domain ${domain?.status}` };
      }
      const domains = await request('GET', '/api/super-admin/domains', { token });
      const stD = expectStatus(domains, 200);
      if (!stD.ok) return stD;
      const ok = (domains.json.data || []).some((d) => d.hostname === 'harness-a.localhost' && d.status === 'ACTIVE');
      return { ok, detail: ok ? '' : 'domain harness-a.localhost tidak ada/aktif' };
    });

    test('storefront: tenant aktif context 200; suspend → 404 → activate → 200', async () => {
      const token = need(ctx.super?.token, 'super token');
      const tB = need(ctx.tenantB, 'tenantB');
      const okCtx = expectStatus(await request('GET', '/api/storefront/context', { headers: SF('harness-a') }), 200);
      if (!okCtx.ok) return okCtx;
      const sus = await request('POST', `/api/super-admin/tenants/${tB}/suspend`, { token });
      const stS = expectStatus(sus, 200);
      if (!stS.ok) return stS;
      const blocked = await request('GET', '/api/storefront/context', { headers: SF('harness-b') });
      const stB = expectStatus(blocked, 404);
      if (!stB.ok) return stB;
      const act = await request('POST', `/api/super-admin/tenants/${tB}/activate`, { token });
      if (!expectStatus(act, 200).ok) return { ok: false, detail: 'reactivate gagal' };
      return expectStatus(await request('GET', '/api/storefront/context', { headers: SF('harness-b') }), 200);
    });

    test('super-admin: user + membership Admin Jastiper tenant A; login admin A', async () => {
      const token = need(ctx.super?.token, 'super token');
      const tA = need(ctx.tenantA, 'tenantA');
      const userRes = await request('POST', '/api/super-admin/users', {
        token,
        body: { email: 'admin-a@harness.test', password: HARNESS_PASSWORD, name: 'Admin A', phone: '081299990001' },
      });
      const stU = expectStatus(userRes, 201);
      if (!stU.ok) return stU;
      const userId = userRes.json.data.id;
      const noHash = !JSON.stringify(userRes.json).includes('passwordHash');
      const mem = await request('POST', `/api/super-admin/tenants/${tA}/members`, {
        token,
        body: { userId, role: 'ADMIN_JASTIPER' },
      });
      const stM = expectStatus(mem, 201);
      if (!stM.ok) return stM;
      const secondAdminUser = await request('POST', '/api/super-admin/users', {
        token,
        body: { email: 'admin-a2@harness.test', password: HARNESS_PASSWORD, name: 'Admin A2' },
      });
      if (!expectStatus(secondAdminUser, 201).ok) return { ok: false, detail: 'create admin A2 gagal' };
      const conflictAdmin = await request('POST', `/api/super-admin/tenants/${tA}/members`, {
        token,
        body: { userId: secondAdminUser.json.data.id, role: 'ADMIN_JASTIPER' },
      });
      const stConflict = expectStatus(conflictAdmin, 409);
      if (!stConflict.ok) return stConflict;
      const { res, data } = await login('admin-a@harness.test', HARNESS_PASSWORD);
      const stL = expectStatus(res, 200);
      if (!stL.ok) return stL;
      ctx.tenantAdmin = { token: data.accessToken };
      const ok = noHash && data.activeContext?.membershipRole === 'ADMIN_JASTIPER' && data.activeContext?.tenantSlug === 'harness-a';
      return { ok, detail: ok ? '' : snippet(res) };
    });

    // ── Super Admin stores/menus + admin catalog/QRIS ─────────────
    test('super-admin: buat Toko & menu global; menu global read-only bagi Admin Jastiper', async () => {
      const token = need(ctx.super?.token, 'super token');
      const store = await request('POST', '/api/super-admin/stores', {
        token,
        body: { name: 'Harness Store', slug: 'harness-store', address: 'Jl. Uji' },
      });
      const stS = expectStatus(store, 201);
      if (!stS.ok) return stS;
      ctx.storeId = store.json.data.id;
      const dup = await request('POST', '/api/super-admin/stores', { token, body: { name: 'Dup', slug: 'harness-store' } });
      const stDup = expectStatus(dup, 409);
      if (!stDup.ok) return stDup;
      const menu = await request('POST', '/api/super-admin/menus', {
        token,
        body: { storeId: ctx.storeId, name: 'Nasi Harness', category: 'Makanan', price: 20000 },
      });
      const stM = expectStatus(menu, 201);
      if (!stM.ok) return stM;
      ctx.globalMenuA = menu.json.data.id;
      const adminTries = await request('PATCH', `/api/super-admin/menus/${ctx.globalMenuA}`, {
        token: ctx.tenantAdmin?.token,
        body: { price: 1 },
      });
      return expectStatus(adminTries, 403);
    });

    test('admin: atur fee tenant & tolak fee negatif', async () => {
      const token = need(ctx.tenantAdmin?.token, 'admin A token');
      const bad = await request('PATCH', '/api/admin/tenant', { token, body: { jastipFeePerItem: -1 } });
      const stBad = expectStatus(bad, 400);
      if (!stBad.ok) return stBad;
      const res = await request('PATCH', '/api/admin/tenant', { token, body: { jastipFeePerItem: 1500 } });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const ok = res.json.data.jastipFeePerItem === 1500;
      return { ok, detail: ok ? '' : snippet(res) };
    });

    test('admin: tambah menu global ke etalase & duplikat 409', async () => {
      const token = need(ctx.tenantAdmin?.token, 'admin A token');
      const res = await request('POST', '/api/admin/tenant-menus', { token, body: { menuId: need(ctx.globalMenuA, 'menuA') } });
      const st = expectStatus(res, 201);
      if (!st.ok) return st;
      ctx.tenantMenuId = res.json.data.id;
      const dup = await request('POST', '/api/admin/tenant-menus', { token, body: { menuId: ctx.globalMenuA } });
      return expectStatus(dup, 409);
    });

    test('admin: upload QRIS multipart → aktif, ganti QRIS simpan riwayat, aktifkan kembali', async () => {
      const token = need(ctx.tenantAdmin?.token, 'admin A token');
      const makeForm = (label) => {
        const form = new FormData();
        form.append('qris', pngBlob(), 'qris.png');
        form.append('label', label);
        form.append('merchantName', 'Merchant Harness');
        return form;
      };
      const first = await request('POST', '/api/admin/qris-accounts', { token, form: makeForm('QRIS Awal') });
      const st1 = expectStatus(first, 201);
      if (!st1.ok) return st1;
      const dir = path.join(uploadDir, 'public', 'qris');
      const before = readdirSync(dir).sort().join();
      const invalid = makeForm('QRIS Rusak');
      invalid.set('qris', new Blob([emptyPng], { type: 'image/png' }), 'empty.png');
      const rejected = await request('POST', '/api/admin/qris-accounts', { token, form: invalid });
      const after = await request('GET', '/api/admin/qris-accounts', { token });
      if (rejected.status !== 400 || rejected.json?.error?.code !== 'INVALID_PROOF' ||
          after.json?.data?.length !== 1 || !after.json.data[0].isActive || after.json.data[0].id !== first.json.data.id ||
          readdirSync(dir).sort().join() !== before) return { ok: false, detail: 'QRIS tanpa piksel mengubah data atau file' };
      const second = await request('POST', '/api/admin/qris-accounts', { token, form: makeForm('QRIS Baru') });
      const st2 = expectStatus(second, 201);
      if (!st2.ok) return st2;
      const list = await request('GET', '/api/admin/qris-accounts', { token });
      if (!expectStatus(list, 200).ok) return { ok: false, detail: 'list qris gagal' };
      const active = list.json.data.filter((q) => q.isActive);
      const okActive = active.length === 1 && active[0].id === second.json.data.id && list.json.data.length === 2;
      const react = await request('POST', `/api/admin/qris-accounts/${first.json.data.id}/activate`, { token });
      const st3 = expectStatus(react, 200);
      if (!st3.ok) return st3;
      const list2 = await request('GET', '/api/admin/qris-accounts', { token });
      const active2 = list2.json.data.filter((q) => q.isActive);
      return { ok: okActive && active2.length === 1 && active2[0].id === first.json.data.id, detail: okActive ? '' : 'state QRIS aktif salah' };
    });

    test('admin: upload gambar publik (logo/menu) tersaji lewat /files/public', async () => {
      const token = need(ctx.tenantAdmin?.token, 'admin A token');
      const form = new FormData();
      form.append('image', pngBlob(), 'logo.png');
      const res = await request('POST', '/api/admin/uploads/image', { token, form });
      const st = expectStatus(res, 201);
      if (!st.ok) return st;
      const url = res.json.data.url;
      if (!String(url).startsWith('/files/public/tenant/')) return { ok: false, detail: `url=${url}` };
      const fetched = await request('GET', url);
      const stF = expectStatus(fetched, 200);
      if (!stF.ok) return stF;
      const ok = fetched.contentType.includes('image/png') && fetched.buffer?.subarray(0, 4).toString('hex') === '89504e47';
      return { ok, detail: ok ? '' : 'file publik tidak tersaji benar' };
    });

    test('admin: buat menu custom + otomatis masuk etalase', async () => {
      const token = need(ctx.tenantAdmin?.token, 'admin A token');
      const res = await request('POST', '/api/admin/custom-menus', {
        token,
        body: { name: 'Custom Harness', price: 30000, category: 'Paket' },
      });
      const st = expectStatus(res, 201);
      if (!st.ok) return st;
      ctx.customMenuA = res.json.data.id;
      const list = await request('GET', '/api/admin/tenant-menus', { token });
      const ok = (list.json?.data || []).some((row) => row.menuId === ctx.customMenuA);
      return { ok, detail: ok ? '' : 'custom menu tidak muncul di etalase' };
    });

    test('storefront: katalog tenant A memisahkan harga menu & fee jastip', async () => {
      const res = await request('GET', '/api/storefront/catalog', { headers: SF('harness-a') });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const globalItem = (res.json.data || []).find((item) => item.menuId === ctx.globalMenuA);
      const customItem = (res.json.data || []).find((item) => item.menuId === ctx.customMenuA);
      const ok =
        globalItem?.price === 20000 &&
        globalItem?.jastipFeePerItem === 1500 &&
        customItem?.price === 30000 &&
        customItem?.jastipFeePerItem === 1500 &&
        !('totalPrice' in (globalItem || {}));
      return { ok, detail: ok ? '' : JSON.stringify(globalItem) };
    });

    test('storefront: katalog demo tidak menampilkan menu tenant A', async () => {
      const res = await request('GET', '/api/storefront/catalog', { headers: SF('demo') });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const ids = (res.json.data || []).map((i) => i.menuId);
      const ok = !ids.includes(ctx.globalMenuA);
      const menu = (res.json.data || []).find((i) => i.name === 'Nasi Ayam Sambal Ijo');
      if (!menu) return { ok: false, detail: 'Nasi Ayam Sambal Ijo tidak ada di katalog demo' };
      ctx.demoMenuId = menu.menuId;
      const ok2 = menu.price === 20000 && menu.jastipFeePerItem === 5000;
      return { ok: ok && ok2, detail: ok && ok2 ? '' : JSON.stringify(menu) };
    });

    // ── Demo order & payment flow ────────────────────────────────
    test('storefront: checkout menghitung ulang total server-side (harga client diabaikan)', async () => {
      const res = await request('POST', '/api/storefront/orders', {
        headers: SF('demo'),
        body: {
          attemptKey: randomBytes(32).toString('hex'),
          items: [{ menuId: need(ctx.demoMenuId, 'menu demo'), quantity: 2, notes: 'tanpa sambal', price: 1 }],
          customer: { name: 'Harness Customer', phone: '081234567890', note: 'tes order' },
        },
      });
      const st = expectStatus(res, 201);
      if (!st.ok) return st;
      ctx.order1 = res.json.data;
      const ok =
        res.json.data.subtotal === 40000 &&
        res.json.data.jastipTotal === 10000 &&
        res.json.data.grandTotal === 50000 &&
        Boolean(res.json.data.accessToken) &&
        /^ORD-\d{8}-[A-F0-9]{6}$/.test(res.json.data.orderNumber || '');
      return { ok, detail: ok ? '' : JSON.stringify(res.json.data) };
    });

    test('storefront: item tidak tersedia / HP invalid ditolak 400', async () => {
      const badItem = await request('POST', '/api/storefront/orders', {
        headers: SF('demo'),
        body: { attemptKey: randomBytes(32).toString('hex'), items: [{ menuId: 'tidak-ada', quantity: 1 }], customer: { name: 'Nope', phone: '081234567890' } },
      });
      const st1 = expectStatus(badItem, 400);
      if (!st1.ok) return st1;
      const badPhone = await request('POST', '/api/storefront/orders', {
        headers: SF('demo'),
        body: { attemptKey: randomBytes(32).toString('hex'), items: [{ menuId: need(ctx.demoMenuId, 'menu demo'), quantity: 1 }], customer: { name: 'Nope', phone: 'abc' } },
      });
      return expectStatus(badPhone, 400);
    });

    test('checkout: batas baris dan token salah ditolak sebelum membuat order', async () => {
      const line = { menuId: ctx.demoMenuId, quantity: 1 };
      const post = (count, authorization) => request('POST', '/api/storefront/orders', {
        headers: { ...SF('demo'), ...(authorization === undefined ? {} : { Authorization: authorization }) },
        body: { attemptKey: randomBytes(32).toString('hex'), items: Array(count).fill(line), customer: { name: 'Batas', phone: '081234567890' } },
      });
      const results = await Promise.all([post(101), post(1, 'Bearer expired'), post(1, 'Basic invalid'), post(1, '')]);
      const statuses = results.map(r => r.status).join();
      return { ok: statuses === '400,401,401,401', detail: statuses };
    });

    test('checkout: 100 baris dengan nama panjang tidak boleh membuat order yang tidak bisa dicetak', async () => {
      const token = ctx.super.token;
      const words = lengths => lengths.map(n => 'A'.repeat(n)).join(' ');
      const store = await request('POST', '/api/super-admin/stores', {
        token, body: { name: words([30, 53, 34]), slug: 'receipt-limit' },
      });
      if (store.status !== 201) return expectStatus(store, 201);
      const menu = await request('POST', '/api/super-admin/menus', {
        token, body: { storeId: store.json.data.id, name: words([52, 52, 52]), price: 5000, category: 'Makanan' },
      });
      if (menu.status !== 201) return expectStatus(menu, 201);
      const menuId = menu.json.data.id;
      const listed = await request('POST', '/api/admin/tenant-menus', { token: ctx.demoAdmin.token, body: { menuId } });
      if (listed.status !== 201) return expectStatus(listed, 201);
      const result = await request('POST', '/api/storefront/orders', {
        headers: SF('demo'), body: { attemptKey: randomBytes(32).toString('hex'), items: Array(100).fill({ menuId, quantity: 1 }), customer: { name: 'Batas', phone: '081234567890' } },
      });
      return { ok: result.status === 400 && result.json.error?.code === 'RECEIPT_TOO_LONG', detail: `${result.status} ${result.json.error?.code}` };
    });

    test('storefront: get order by access token (HP dinormalisasi +62, QRIS snapshot)', async () => {
      const res = await request('GET', `/api/storefront/orders/${need(ctx.order1?.accessToken, 'accessToken order1')}`, {
        headers: SF('demo'),
      });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const d = res.json.data;
      const image = await request('GET', d.qris?.qrisImageUrl);
      if (image.status !== 200 || !image.contentType.startsWith('image/png') ||
          !image.buffer?.subarray(0, 8).equals(PNG_BYTES.subarray(0, 8))) {
        return { ok: false, detail: `QRIS ${d.qris?.qrisImageUrl}: HTTP ${image.status}, bukan PNG` };
      }
      const ok = d.customer.phone === '+6281234567890' && d.status === 'WAITING_PAYMENT' && d.qris?.merchantName === 'Jastip Viral Bandung' && d.items.length === 1;
      return { ok, detail: ok ? '' : JSON.stringify({ phone: d.customer?.phone, status: d.status }) };
    });

    test('storefront: upload bukti bayar validasi tipe, lalu SUBMITTED; upload kedua 409', async () => {
      const token = need(ctx.order1?.accessToken, 'accessToken order1');
      const badForm = new FormData();
      badForm.append('proof', new Blob([Buffer.from('bukan gambar')], { type: 'text/plain' }), 'fake.txt');
      badForm.append('senderName', 'Budi');
      const bad = await request('POST', `/api/storefront/orders/${token}/payments`, { headers: SF('demo'), form: badForm });
      const stBad = expectStatus(bad, 400);
      if (!stBad.ok) return stBad;

      for (const [type, bytes] of [
        ['image/png', PNG_BYTES.subarray(0, 4)],
        ['image/png', emptyPng],
        ['image/png', PNG_BYTES.subarray(0, -1)],
        ['image/jpeg', PNG_BYTES],
        ['image/jpeg', Buffer.from('ffd8ffe000104a464946', 'hex')],
        ['image/webp', Buffer.from('RIFF1234WEBP')],
        ['application/pdf', Buffer.from('%PDF-1.7\n%%EOF')],
        ['', PNG_BYTES],
      ]) {
        const malformed = new FormData();
        malformed.append('proof', new Blob([bytes], { type }), 'upload');
        malformed.append('senderName', 'Budi');
        const result = await request('POST', `/api/storefront/orders/${token}/payments`, { headers: SF('demo'), form: malformed });
        if (result.status !== 400) return { ok: false, detail: `Bukti rusak ${type}: ${result.status}` };
      }
      for (const pages of [1, 20]) {
        const form = new FormData();
        form.append('proof', new Blob([malformedPdf(pages)], { type: 'application/pdf' }), 'proof.pdf');
        form.append('senderName', 'Budi');
        const result = await request('POST', `/api/storefront/orders/${token}/payments`, { headers: SF('demo'), form });
        if (result.status !== 400 || result.json?.error?.code !== 'INVALID_PROOF') {
          return { ok: false, detail: `PDF rusak halaman ${pages}: ${result.status}` };
        }
      }
      const long = new FormData();
      long.append('proof', pngBlob(), 'bukti.png');
      long.append('senderName', 'A'.repeat(121));
      const paymentPath = `/api/storefront/orders/${token}/payments`;
      if ((await request('POST', paymentPath, { headers: SF('demo'), form: long })).status !== 400) {
        return { ok: false, detail: 'Nama pengirim terlalu panjang diterima' };
      }
      const form = new FormData();
      form.append('proof', pngBlob(), 'bukti.png');
      form.append('senderName', 'Budi Santoso');
      if ((await request('POST', paymentPath, { headers: SF('demo'), token: 'expired', form })).status !== 401) {
        return { ok: false, detail: 'Token customer tidak valid diterima' };
      }
      form.append('note', 'transfer QRIS');
      const okRes = await request('POST', `/api/storefront/orders/${token}/payments`, { headers: SF('demo'), form });
      const stOk = expectStatus(okRes, 201);
      if (!stOk.ok) return stOk;
      ctx.order1PaymentId = okRes.json.data.id;
      const okStatus = okRes.json.data.status === 'SUBMITTED' && okRes.json.data.amount === 50000;
      const dupForm = new FormData();
      dupForm.append('proof', pngBlob(), 'bukti2.png');
      dupForm.append('senderName', 'Budi');
      const dup = await request('POST', `/api/storefront/orders/${token}/payments`, { headers: SF('demo'), form: dupForm });
      const stDup = expectStatus(dup, 409);
      return { ok: okStatus && stDup.ok, detail: okStatus && stDup.ok ? '' : `status=${okRes.status}, dup=${dup.status}` };
    });

    test('admin: list & detail order memuat payment proof URL privat yang bisa diakses', async () => {
      const token = need(ctx.demoAdmin?.token, 'demo admin token');
      const list = await request('GET', '/api/admin/orders?search=Harness', { token });
      const stL = expectStatus(list, 200);
      if (!stL.ok) return stL;
      const found = (list.json.data || []).some((o) => o.id === ctx.order1.orderId);
      const detail = await request('GET', `/api/admin/orders/${ctx.order1.orderId}`, { token });
      const stD = expectStatus(detail, 200);
      if (!stD.ok) return stD;
      const payment = detail.json.data.payments.find((p) => p.id === ctx.order1PaymentId);
      const proofPath = payment?.proofUrl || '';
      if (!proofPath.startsWith('/api/files/private/')) return { ok: false, detail: `proofUrl tidak privat: ${proofPath}` };
      const fileRes = await request('GET', proofPath);
      const stFile = expectStatus(fileRes, 200);
      if (!stFile.ok) return stFile;
      const isPng = fileRes.contentType.includes('image/png') && fileRes.buffer?.subarray(0, 4).toString('hex') === '89504e47';
      const lastChar = proofPath.slice(-1);
      const tampered = await request('GET', `${proofPath.slice(0, -1)}${lastChar === '0' ? '1' : '0'}`);
      const stTamper = expectStatus(tampered, 403);
      return { ok: found && isPng && stTamper.ok, detail: found && isPng && stTamper.ok ? '' : 'proof privat gagal' };
    });

    test('isolasi: admin A tidak bisa akses order demo (404), admin demo ditolak route super-admin (403)', async () => {
      const adminToken = need(ctx.tenantAdmin?.token, 'admin A token');
      const demoAdmin = need(ctx.demoAdmin?.token, 'demo admin token');
      const adminCross = await request('GET', `/api/admin/orders/${need(ctx.order1?.orderId, 'order1')}`, { token: adminToken });
      const st1 = expectStatus(adminCross, 404);
      if (!st1.ok) return st1;
      const superDenied = await request('GET', '/api/super-admin/tenants', { token: demoAdmin });
      const st2 = expectStatus(superDenied, 403);
      if (!st2.ok) return st2;
      const superToAdmin = await request('GET', '/api/admin/tenant', { token: need(ctx.super?.token, 'super token') });
      return expectStatus(superToAdmin, 403);
    });

    test('admin: verifikasi pembayaran → PAYMENT_VERIFIED, receipt PNG + resi + tracking token', async () => {
      const token = need(ctx.demoAdmin?.token, 'demo admin token');
      const res = await request('POST', `/api/admin/orders/${need(ctx.order1?.orderId, 'order1')}/payments/${need(ctx.order1PaymentId, 'payment1')}/verify`, { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const d = res.json.data;
      ctx.verify1 = d;
      const okShape =
        d.order?.status === 'PAYMENT_VERIFIED' &&
        /^RCP-\d{8}-[A-F0-9]{6}$/.test(d.receiptNumber || '') &&
        /^JST-\d{8}-[A-F0-9]{6}$/.test(d.resiNumber || '') &&
        typeof d.trackingToken === 'string' &&
        d.trackingToken.length > 20;
      ctx.receiptNumber1 = d.receiptNumber;
      ctx.resiNumber1 = d.resiNumber;
      ctx.trackingToken1 = d.trackingToken;
      const receipt = await request('GET', `/api/admin/orders/${need(ctx.order1?.orderId, 'order1')}/receipt`, { token });
      const stR = expectStatus(receipt, 200);
      if (!stR.ok) return stR;
      const isPng = receipt.contentType.includes('image/png') && receipt.buffer?.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
      const again = await request('POST', `/api/admin/orders/${ctx.order1.orderId}/payments/${ctx.order1PaymentId}/verify`, { token });
      const stAgain = expectStatus(again, 409);
      return { ok: okShape && isPng && stAgain.ok, detail: okShape && isPng && stAgain.ok ? '' : JSON.stringify({ shape: okShape, png: isPng, again: again.status }) };
    });

    test('tracking: verifikasi resi + HP; salah HP 404 generik; token terikat tenant', async () => {
      const wrong = await request('POST', '/api/storefront/tracking/verify', {
        headers: SF('demo'),
        body: { resiNumber: need(ctx.resiNumber1, 'resi1'), phone: '089999999999' },
      });
      const stWrong = expectStatus(wrong, 404);
      if (!stWrong.ok) return stWrong;
      const generic = !JSON.stringify(wrong.json).includes('Harness Customer');
      const okRes = await request('POST', '/api/storefront/tracking/verify', {
        headers: SF('demo'),
        body: { resiNumber: ctx.resiNumber1, phone: '081234567890' },
      });
      const stOk = expectStatus(okRes, 200);
      if (!stOk.ok) return stOk;
      const trackingAccess = okRes.json.data.trackingAccessToken;
      ctx.trackingAccess1 = trackingAccess;
      const order = await request('GET', '/api/storefront/tracking/order', { headers: SF('demo'), token: trackingAccess });
      const stO = expectStatus(order, 200);
      if (!stO.ok) return stO;
      const okData = order.json.data.status === 'PAYMENT_VERIFIED' && order.json.data.resi?.resiNumber === ctx.resiNumber1 && order.json.data.receipt?.receiptNumber === ctx.receiptNumber1;
      const receipt = await request('GET', '/api/storefront/tracking/receipt', { headers: SF('demo'), token: trackingAccess });
      const stR = expectStatus(receipt, 200);
      const wrongTenant = await request('GET', '/api/storefront/tracking/order', { headers: SF('demo-2'), token: trackingAccess });
      const stT = expectStatus(wrongTenant, 404);
      const staffTokenDenied = await request('GET', '/api/storefront/tracking/order', { headers: SF('demo'), token: need(ctx.demoAdmin?.token, 'admin token') });
      const stS = expectStatus(staffTokenDenied, 401);
      return { ok: generic && okData && stR.ok && stT.ok && stS.ok, detail: generic && okData && stR.ok && stT.ok && stS.ok ? '' : 'tracking gagal' };
    });

    test('admin: tandai siap diproses; duplikat 409', async () => {
      const token = need(ctx.demoAdmin?.token, 'demo admin token');
      const res = await request('POST', `/api/admin/orders/${need(ctx.order1?.orderId, 'order1')}/ready`, { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const ok = res.json.data.status === 'READY_TO_PROCESS';
      const again = await request('POST', `/api/admin/orders/${ctx.order1.orderId}/ready`, { token });
      const stAgain = expectStatus(again, 409);
      return { ok: ok && stAgain.ok, detail: ok && stAgain.ok ? '' : `again=${again.status}` };
    });

    test('admin: assign manual ke Re-Jastiper + Re-Jastiper hanya lihat order miliknya', async () => {
      const token = need(ctx.demoAdmin?.token, 'demo admin token');
      const members = await request('GET', '/api/admin/members?role=RE_JASTIPER', { token });
      const stM = expectStatus(members, 200);
      if (!stM.ok) return stM;
      const rej = (members.json.data || []).find((m) => m.user?.email === REJ_EMAIL);
      if (!rej) return { ok: false, detail: 'Re-Jastiper demo tidak ada di list members' };
      ctx.rejDemoMembershipId = rej.id;
      const added = await request('POST', '/api/admin/rejastipers', {
        token, body: { email: 'first@harness.test', name: 'Pelaksana Awal', password: HARNESS_PASSWORD },
      });
      if (added.status !== 201 || 'status' in added.json.data.user) return { ok: false, detail: 'Data anggota baru salah' };
      const path = `/api/admin/orders/${ctx.order1.orderId}/assign`;
      const first = await request('POST', path, { token, body: { assigneeUserId: added.json.data.userId } });
      if (first.status !== 200) return expectStatus(first, 200);
      const expectedAssignmentId = first.json.data.assignments.find(a => a.status === 'ACTIVE').id;
      const stale = await request('POST', path, { token, body: { assigneeUserId: rej.userId } });
      if (stale.status !== 409) return expectStatus(stale, 409);
      const assign = await request('POST', path, { token, body: { assigneeUserId: rej.userId, expectedAssignmentId } });
      const stA = expectStatus(assign, 200);
      if (!stA.ok) return stA;
      const active = (assign.json.data.assignments || []).find((a) => a.status === 'ACTIVE');
      const okAssign = active?.source === 'MANUAL_ASSIGN' && active?.assignee?.email === REJ_EMAIL;
      const rejOrders = await request('GET', '/api/rejastiper/orders', { token: need(ctx.rejDemo?.token, 'rejDemo token') });
      const stO = expectStatus(rejOrders, 200);
      if (!stO.ok) return stO;
      const listed = (rejOrders.json.data || []).some((o) => o.id === ctx.order1.orderId);
      const otherTenant = await request('GET', `/api/rejastiper/orders/${ctx.order1.orderId}`, { token: need(ctx.rejTwo?.token, 'rejTwo token') });
      const stOther = expectStatus(otherTenant, 404);
      const rejAdminDenied = await request('GET', '/api/admin/tenant', { token: need(ctx.rejDemo?.token, 'rejDemo token') });
      const stDenied = expectStatus(rejAdminDenied, 403);
      return { ok: okAssign && listed && stOther.ok && stDenied.ok, detail: okAssign && listed && stOther.ok && stDenied.ok ? '' : 'assign/rejastiper gagal' };
    });

    test('re-jastiper: start → IN_PROCESS; upload bukti pembelian → PURCHASE_PROOF_UPLOADED', async () => {
      const token = need(ctx.rejDemo?.token, 'rejDemo token');
      const orderId = need(ctx.order1?.orderId, 'order1');
      const start = await request('POST', `/api/rejastiper/orders/${orderId}/start`, { token });
      const stStart = expectStatus(start, 200);
      if (!stStart.ok) return stStart;
      const okStart = start.json.data.status === 'IN_PROCESS';
      const again = await request('POST', `/api/rejastiper/orders/${orderId}/start`, { token });
      const stAgain = expectStatus(again, 409);
      const form = new FormData();
      form.append('proof', pngBlob(), 'struk.png');
      form.append('note', 'Struk pembelian');
      const proof = await request('POST', `/api/rejastiper/orders/${orderId}/proof-of-purchase`, { token, form });
      const stProof = expectStatus(proof, 201);
      if (!stProof.ok) return stProof;
      const read = await request('GET', `/api/rejastiper/orders/${orderId}`, { token });
      const privateData = [start, proof, read].some(r => r.status >= 400 || /"(payments|latestPayment|proofUrl)":/.test(JSON.stringify(r.json.data)));
      const okProof = !privateData && proof.json.data.status === 'PURCHASE_PROOF_UPLOADED' && proof.json.data.proofs?.length === 1 && read.json.data.proofs?.[0]?.fileUrl;
      const proofUrl = proof.json.data.proofs?.[0]?.fileUrl;
      ctx.proofUrl = proofUrl;
      return { ok: okStart && stAgain.ok && okProof, detail: okStart && stAgain.ok && okProof ? '' : `start=${start.status}, proof=${proof.status}` };
    });

    test('admin: complete dari PURCHASE_PROOF_UPLOADED; assignment COMPLETED; terminal 409', async () => {
      const token = need(ctx.demoAdmin?.token, 'demo admin token');
      const orderId = need(ctx.order1?.orderId, 'order1');
      const res = await request('POST', `/api/admin/orders/${orderId}/complete`, { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const ok =
        res.json.data.status === 'COMPLETED' &&
        (res.json.data.assignments || []).some((a) => a.status === 'COMPLETED');
      const again = await request('POST', `/api/admin/orders/${orderId}/complete`, { token });
      const stAgain = expectStatus(again, 409);
      const failTerminal = await request('POST', `/api/admin/orders/${orderId}/fail`, { token, body: { reason: 'coba gagalkan' } });
      const stFail = expectStatus(failTerminal, 409);
      return { ok: ok && stAgain.ok && stFail.ok, detail: ok && stAgain.ok && stFail.ok ? '' : `complete=${res.status}` };
    });

    test('tracking: bukti pembelian tampil dengan peringatan privasi + verifikasi token link', async () => {
      const okRes = await request('POST', '/api/storefront/tracking/verify', {
        headers: SF('demo'),
        body: { trackingToken: need(ctx.trackingToken1, 'tracking token'), phone: '081234567890' },
      });
      const st = expectStatus(okRes, 200);
      if (!st.ok) return st;
      const token = okRes.json.data.trackingAccessToken;
      const order = await request('GET', '/api/storefront/tracking/order', { headers: SF('demo'), token });
      const stO = expectStatus(order, 200);
      if (!stO.ok) return stO;
      const d = order.json.data;
      const ok = d.status === 'COMPLETED' && d.proofs?.length >= 1 && typeof d.proofPrivacyWarning === 'string' && d.proofPrivacyWarning.length > 10;
      const img = await request('GET', d.proofs?.[0]?.fileUrl || '');
      const stImg = expectStatus(img, 200);
      return { ok: ok && stImg.ok, detail: ok && stImg.ok ? '' : 'proof tracking gagal' };
    });

    test('tracking: 10 × 404, ke-11 429, tenant terpisah, pulih setelah 5 menit', async () => {
      const attempt = (i, slug = 'demo') => request('POST', '/api/storefront/tracking/verify', {
        headers: { ...SF(slug), 'X-Forwarded-For': `192.0.2.${i}, 198.51.100.42` },
        body: { resiNumber: ctx.resiNumber1, phone: '080000000000' },
      });
      const advance = ms => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('Jam uji tidak merespons')), 2000);
        backend.child.once('message', () => { clearTimeout(timer); resolve(); });
        backend.child.send(ms);
      });
      for (let i = 1; i <= 11; i++) {
        if (i === 2) await advance(240000);
        const result = await attempt(i);
        const status = expectStatus(result, i === 11 ? 429 : 404, `percobaan ${i}`);
        if (!status.ok) return status;
      }
      const other = await attempt(12, 'demo-2');
      if (other.status !== 404) return { ok: false, detail: 'tenant lain ikut dibatasi' };
      await advance(300000);
      if ((await attempt(13)).status !== 404 || (await attempt(14)).status !== 429) {
        return { ok: false, detail: 'Hanya percobaan pertama boleh kedaluwarsa' };
      }
      await advance(540000);
      return expectStatus(await attempt(15), 404);
    });

    test('flow: reject payment (alasan wajib) lalu customer unggah ulang & verifikasi', async () => {
      const adminToken = need(ctx.demoAdmin?.token, 'demo admin token');
      const created = await request('POST', '/api/storefront/orders', {
        headers: SF('demo'),
        body: {
          attemptKey: randomBytes(32).toString('hex'),
          items: [{ menuId: need(ctx.demoMenuId, 'menu demo'), quantity: 1, price: 1 }],
          customer: { name: 'Order Dua', phone: '081211112222' },
        },
      });
      const stC = expectStatus(created, 201);
      if (!stC.ok) return stC;
      ctx.order2 = created.json.data;
      if (created.json.data.grandTotal !== 25000) return { ok: false, detail: `total server salah: ${created.json.data.grandTotal}` };
      const form = new FormData();
      form.append('proof', pngBlob(), 'bukti.png');
      form.append('senderName', 'Pengirim Dua');
      const pay = await request('POST', `/api/storefront/orders/${ctx.order2.accessToken}/payments`, { headers: SF('demo'), form });
      const stP = expectStatus(pay, 201);
      if (!stP.ok) return stP;
      ctx.order2PaymentId = pay.json.data.id;
      const shortReason = await request('POST', `/api/admin/orders/${ctx.order2.orderId}/payments/${ctx.order2PaymentId}/reject`, { token: adminToken, body: { reason: 'x' } });
      const stShort = expectStatus(shortReason, 400);
      if (!stShort.ok) return stShort;
      const reject = await request('POST', `/api/admin/orders/${ctx.order2.orderId}/payments/${ctx.order2PaymentId}/reject`, { token: adminToken, body: { reason: 'Nominal tidak cocok' } });
      const stRej = expectStatus(reject, 200);
      if (!stRej.ok) return stRej;
      const okRej = reject.json.data.status === 'WAITING_PAYMENT' && reject.json.data.payments?.[0]?.status === 'REJECTED';
      const form2 = new FormData();
      form2.append('proof', pngBlob(), 'bukti2.png');
      form2.append('senderName', 'Pengirim Dua');
      const pay2 = await request('POST', `/api/storefront/orders/${ctx.order2.accessToken}/payments`, { headers: SF('demo'), form: form2 });
      const stP2 = expectStatus(pay2, 201);
      if (!stP2.ok) return stP2;
      ctx.order2Payment2Id = pay2.json.data.id;
      const verify = await request('POST', `/api/admin/orders/${ctx.order2.orderId}/payments/${ctx.order2Payment2Id}/verify`, { token: adminToken });
      const stV = expectStatus(verify, 200);
      if (!stV.ok) return stV;
      const okUnique = verify.json.data.receiptNumber !== ctx.receiptNumber1 && verify.json.data.resiNumber !== ctx.resiNumber1;
      return { ok: okRej && okUnique, detail: okRej && okUnique ? '' : `rej=${reject.status}, unique=${okUnique}` };
    });

    test('flow admin self: ready → start SELF → upload proof → complete', async () => {
      const token = need(ctx.demoAdmin?.token, 'demo admin token');
      const orderId = need(ctx.order2?.orderId, 'order2');
      const ready = await request('POST', `/api/admin/orders/${orderId}/ready`, { token });
      if (!expectStatus(ready, 200).ok) return { ok: false, detail: 'ready gagal' };
      const start = await request('POST', `/api/admin/orders/${orderId}/start`, { token });
      const stS = expectStatus(start, 200);
      if (!stS.ok) return stS;
      const selfAssign = (start.json.data.assignments || []).find((a) => a.status === 'ACTIVE');
      const okStart = start.json.data.status === 'IN_PROCESS' && selfAssign?.source === 'SELF';
      const form = new FormData();
      form.append('proof', pngBlob(), 'self-proof.png');
      const proof = await request('POST', `/api/admin/orders/${orderId}/proof-of-purchase`, { token, form });
      const stP = expectStatus(proof, 201);
      if (!stP.ok) return stP;
      const complete = await request('POST', `/api/admin/orders/${orderId}/complete`, { token });
      const stC = expectStatus(complete, 200);
      if (!stC.ok) return stC;
      return { ok: okStart && complete.json.data.status === 'COMPLETED', detail: okStart ? '' : 'assignment SELF salah' };
    });

    test('flow gagal manual: start ditolak saat ada assignment, fail melepas assignment', async () => {
      const adminToken = need(ctx.demoAdmin?.token, 'demo admin token');
      const created = await request('POST', '/api/storefront/orders', {
        headers: SF('demo'),
        body: { attemptKey: randomBytes(32).toString('hex'), items: [{ menuId: need(ctx.demoMenuId, 'menu demo'), quantity: 1 }], customer: { name: 'Order Tiga', phone: '081233334444' } },
      });
      if (!expectStatus(created, 201).ok) return { ok: false, detail: 'create order3 gagal' };
      ctx.order3 = created.json.data;
      const form = new FormData();
      form.append('proof', pngBlob(), 'b3.png');
      form.append('senderName', 'Pengirim Tiga');
      const pay = await request('POST', `/api/storefront/orders/${ctx.order3.accessToken}/payments`, { headers: SF('demo'), form });
      if (!expectStatus(pay, 201).ok) return { ok: false, detail: 'pay order3 gagal' };
      const verify = await request('POST', `/api/admin/orders/${ctx.order3.orderId}/payments/${pay.json.data.id}/verify`, { token: adminToken });
      if (!expectStatus(verify, 200).ok) return { ok: false, detail: 'verify order3 gagal' };
      const ready = await request('POST', `/api/admin/orders/${ctx.order3.orderId}/ready`, { token: adminToken });
      if (!expectStatus(ready, 200).ok) return { ok: false, detail: 'ready order3 gagal' };
      const members = await request('GET', '/api/admin/members?role=RE_JASTIPER', { token: adminToken });
      const rejUserId = (members.json?.data || []).find((m) => m.user?.email === REJ_EMAIL)?.userId;
      const assign = await request('POST', `/api/admin/orders/${ctx.order3.orderId}/assign`, { token: adminToken, body: { assigneeUserId: rejUserId } });
      if (!expectStatus(assign, 200).ok) return { ok: false, detail: 'assign order3 gagal' };
      const startSelf = await request('POST', `/api/admin/orders/${ctx.order3.orderId}/start`, { token: adminToken });
      const stStart = expectStatus(startSelf, 409);
      if (!stStart.ok) return stStart;
      const failRes = await request('POST', `/api/admin/orders/${ctx.order3.orderId}/fail`, { token: adminToken, body: { reason: 'Customer minta batal' } });
      const stFail = expectStatus(failRes, 200);
      if (!stFail.ok) return stFail;
      const okFail =
        failRes.json.data.status === 'FAILED_EXPIRED' &&
        failRes.json.data.failureReason === 'Customer minta batal' &&
        (failRes.json.data.assignments || []).every((a) => a.status !== 'ACTIVE');
      const rejAccess = await request('GET', `/api/rejastiper/orders/${ctx.order3.orderId}`, { token: need(ctx.rejDemo?.token, 'rejDemo token') });
      const stRej = expectStatus(rejAccess, 404);
      return { ok: okFail && stRej.ok, detail: okFail && stRej.ok ? '' : 'fail flow gagal' };
    });

    test('flow pool: klaim atomik, dua Re-Jastiper satu 201 satu 409, data customer tersembunyi sebelum klaim', async () => {
      const adminToken = need(ctx.demoAdmin?.token, 'demo admin token');
      const created = await request('POST', '/api/storefront/orders', {
        headers: SF('demo'),
        body: { attemptKey: randomBytes(32).toString('hex'), items: [{ menuId: need(ctx.demoMenuId, 'menu demo'), quantity: 1 }], customer: { name: 'Order Pool', phone: '081255556666' } },
      });
      if (!expectStatus(created, 201).ok) return { ok: false, detail: 'create order4 gagal' };
      ctx.order4 = created.json.data;
      const form = new FormData();
      form.append('proof', pngBlob(), 'b4.png');
      form.append('senderName', 'Pengirim Empat');
      const pay = await request('POST', `/api/storefront/orders/${ctx.order4.accessToken}/payments`, { headers: SF('demo'), form });
      if (!expectStatus(pay, 201).ok) return { ok: false, detail: 'pay order4 gagal' };
      const verify = await request('POST', `/api/admin/orders/${ctx.order4.orderId}/payments/${pay.json.data.id}/verify`, { token: adminToken });
      if (!expectStatus(verify, 200).ok) return { ok: false, detail: 'verify order4 gagal' };
      const ready = await request('POST', `/api/admin/orders/${ctx.order4.orderId}/ready`, { token: adminToken });
      if (!expectStatus(ready, 200).ok) return { ok: false, detail: 'ready order4 gagal' };

      const pool = await request('GET', '/api/rejastiper/pool', { token: need(ctx.rejDemo?.token, 'rejDemo token') });
      const stP = expectStatus(pool, 200);
      if (!stP.ok) return stP;
      const item = (pool.json.data || []).find((o) => o.id === ctx.order4.orderId);
      if (!item) return { ok: false, detail: 'order pool tidak muncul' };
      const privacy = !('customerName' in item) && !('customerPhone' in item);

      const claim1 = await request('POST', `/api/rejastiper/pool/${ctx.order4.orderId}/claim`, { token: need(ctx.rejDemo?.token, 'rejDemo token') });
      const stC1 = expectStatus(claim1, 201);
      if (!stC1.ok) return stC1;
      const okClaim = !/"(payments|latestPayment|proofUrl)":/.test(JSON.stringify(claim1.json.data)) &&
        claim1.json.data.timeline.every(entry => Object.keys(entry).sort().join() === 'createdAt,toStatus') &&
        !JSON.stringify(claim1.json.data).includes(pay.json.data.id) &&
        claim1.json.data.assignments?.some((a) => a.status === 'ACTIVE' && a.source === 'POOL_CLAIM');

      const addUser = await request('POST', '/api/admin/rejastipers', {
        token: adminToken,
        body: { email: 're-b@harness.test', name: 'Re B', password: HARNESS_PASSWORD },
      });
      const stAdd = expectStatus(addUser, 201);
      if (!stAdd.ok) return stAdd;
      const dupMember = await request('POST', '/api/admin/rejastipers', { token: adminToken, body: { email: 're-b@harness.test' } });
      if (!expectStatus(dupMember, 409).ok) return { ok: false, detail: 'duplikat membership tidak 409' };
      const superAsRej = await request('POST', '/api/admin/rejastipers', { token: adminToken, body: { email: SUPER_EMAIL, name: 'Super X', password: HARNESS_PASSWORD } });
      if (!expectStatus(superAsRej, 409).ok) return { ok: false, detail: 'super admin sebagai rejastiper tidak 409' };

      const loginB = await login('re-b@harness.test', HARNESS_PASSWORD);
      if (!expectStatus(loginB.res, 200).ok) return { ok: false, detail: 'login re-b gagal' };
      const path = `/api/rejastiper/orders/${ctx.order4.orderId}`;
      const other = { token: loginB.data.accessToken };
      const proof = new FormData();
      proof.append('proof', pngBlob(), 'proof.png');
      const denied = await Promise.all([
        request('POST', `${path}/start`, other),
        request('POST', `${path}/proof-of-purchase`, { ...other, form: proof }),
        request('POST', `${path}/proof-of-purchase`, { ...other, form: new FormData() }),
        request('POST', `${path}/proof-of-purchase`, { token: ctx.rejDemo.token, form: proof }),
      ]);
      if (denied.map(r => r.status).join() !== '404,404,404,409') return { ok: false, detail: 'Prioritas kepemilikan dan status RJ salah' };
      const claim2 = await request('POST', `/api/rejastiper/pool/${ctx.order4.orderId}/claim`, { token: loginB.data.accessToken });
      const stC2 = expectStatus(claim2, 409);
      if (!stC2.ok) return stC2;
      const codeOk = claim2.json?.error?.code === 'ORDER_ALREADY_CLAIMED';

      const suspendActive = await request('PATCH', `/api/admin/members/${need(ctx.rejDemoMembershipId, 'membership rejDemo')}`, {
        token: adminToken,
        body: { status: 'SUSPENDED' },
      });
      const stSuspend = expectStatus(suspendActive, 409);
      if (!stSuspend.ok) return stSuspend;

      const disablePool = await request('PATCH', '/api/admin/tenant', { token: adminToken, body: { allowPoolClaim: false } });
      if (!expectStatus(disablePool, 200).ok) return { ok: false, detail: 'disable pool gagal' };
      const poolDisabled = await request('GET', '/api/rejastiper/pool', { token: need(ctx.rejDemo?.token, 'rejDemo token') });
      const stDisabled = expectStatus(poolDisabled, 403);
      await request('PATCH', '/api/admin/tenant', { token: adminToken, body: { allowPoolClaim: true } });
      if (!stDisabled.ok) return stDisabled;

      return { ok: privacy && okClaim && codeOk, detail: privacy && okClaim && codeOk ? '' : `privacy=${privacy}, claim=${claim1.status}` };
    });

    test('customer: register/login per tenant, isolasi tenant, order link akun', async () => {
      const reg = await request('POST', '/api/storefront/auth/register', {
        headers: SF('demo'),
        body: { name: 'Customer Harness', phone: '081200001111', email: 'cust@harness.test', password: 'secret123' },
      });
      const stReg = expectStatus(reg, 201);
      if (!stReg.ok) return stReg;
      const custToken = reg.json.data.accessToken;
      ctx.customerToken = custToken;
      const dupPhone = await request('POST', '/api/storefront/auth/register', {
        headers: SF('demo'),
        body: { name: 'Dup', phone: '081200001111', password: 'secret123' },
      });
      const stDup = expectStatus(dupPhone, 409);
      if (!stDup.ok) return stDup;
      const loginPhone = await request('POST', '/api/storefront/auth/login', {
        headers: SF('demo'),
        body: { identifier: '081200001111', password: 'secret123' },
      });
      const stLp = expectStatus(loginPhone, 200);
      if (!stLp.ok) return stLp;
      const loginEmail = await request('POST', '/api/storefront/auth/login', {
        headers: SF('demo'),
        body: { identifier: 'cust@harness.test', password: 'secret123' },
      });
      const stLe = expectStatus(loginEmail, 200);
      if (!stLe.ok) return stLe;
      const wrongPass = await request('POST', '/api/storefront/auth/login', {
        headers: SF('demo'),
        body: { identifier: 'cust@harness.test', password: 'salah' },
      });
      const stWrong = expectStatus(wrongPass, 401);
      if (!stWrong.ok) return stWrong;
      const me = await request('GET', '/api/storefront/auth/me', { headers: SF('demo'), token: custToken });
      const stMe = expectStatus(me, 200);
      if (!stMe.ok) return stMe;
      const crossTenantMe = await request('GET', '/api/storefront/auth/me', { headers: SF('demo-2'), token: custToken });
      const stCross = expectStatus(crossTenantMe, 404);
      if (!stCross.ok) return stCross;
      const toStaff = await request('GET', '/api/admin/tenant', { token: custToken });
      const stStaff = expectStatus(toStaff, [401, 403]);
      if (!stStaff.ok) return stStaff;

      const ordersBefore = await request('GET', '/api/storefront/me/orders', { headers: SF('demo'), token: custToken });
      const stBefore = expectStatus(ordersBefore, 200);
      if (!stBefore.ok) return stBefore;
      const guestNotLinked = (ordersBefore.json.data || []).length === 0;

      const created = await request('POST', '/api/storefront/orders', {
        headers: { ...SF('demo'), Authorization: `Bearer ${custToken}` },
        body: { attemptKey: randomBytes(32).toString('hex'), items: [{ menuId: need(ctx.demoMenuId, 'menu demo'), quantity: 1 }], customer: { name: 'Customer Harness', phone: '081200001111' } },
      });
      const stC = expectStatus(created, 201);
      if (!stC.ok) return stC;
      const ordersAfter = await request('GET', '/api/storefront/me/orders', { headers: SF('demo'), token: custToken });
      const stAfter = expectStatus(ordersAfter, 200);
      if (!stAfter.ok) return stAfter;
      const linked = (ordersAfter.json.data || []).some((o) => o.id === created.json.data.orderId);
      const detail = await request('GET', `/api/storefront/me/orders/${created.json.data.orderId}`, { headers: SF('demo'), token: custToken });
      const stDetail = expectStatus(detail, 200);
      if (!stDetail.ok) return stDetail;
      const otherCustomer = await request('GET', `/api/storefront/orders/${created.json.data.accessToken}`, { headers: SF('demo') });
      const stPublic = expectStatus(otherCustomer, 200);
      return { ok: guestNotLinked && linked && stPublic.ok, detail: guestNotLinked && linked ? '' : `before=${guestNotLinked}, linked=${linked}` };
    });

    test('checkout: retry, payload berubah dan isolasi pembeli serta tenant', async () => {
      const post = (body, token, slug = 'demo') => request('POST', '/api/storefront/orders', { headers: SF(slug), body, token });
      const body = { items: [{ menuId: ctx.demoMenuId, quantity: 1 }], customer: { name: 'Retry', phone: '081234567890' } };
      if ((await post(body)).status !== 400) return { ok: false, detail: 'Kunci wajib' };
      for (const token of [undefined, ctx.customerToken]) {
        const input = { ...body, attemptKey: randomBytes(32).toString('hex') };
        const first = await post(input, token);
        const retry = await post(input, token);
        if (first.status !== 201 || retry.status !== 200 || first.json.data.orderId !== retry.json.data.orderId || first.json.data.accessToken !== retry.json.data.accessToken) {
          return { ok: false, detail: 'Retry tidak memulihkan order' };
        }
        for (const result of [await post({ ...input, items: [{ ...input.items[0], quantity: 2 }] }, token), await post(input, token ? undefined : ctx.customerToken), await post(input, undefined, 'demo-2')]) {
          if (result.status !== 409 || result.json.error?.code !== 'CHECKOUT_CONFLICT' || result.json.data) return { ok: false, detail: 'Konflik checkout tidak ditolak' };
        }
      }
      return { ok: true };
    });

    test('customer: logout mencabut access dan refresh tanpa mencabut login baru', async () => {
      const headers = SF('demo');
      const path = '/api/storefront/auth/';
      const signIn = () => request('POST', path + 'login', { headers, body: { identifier: '081200001111', password: 'secret123' } });
      const old = (await signIn()).json.data;
      const me = token => request('GET', path + 'me', { headers, token });
      const logout = (token, host = headers) => request('POST', path + 'logout', { headers: host, token });
      const refresh = refreshToken => request('POST', path + 'refresh', { headers, body: { refreshToken } });
      const statuses = [];
      statuses.push((await logout()).status, (await logout(old.refreshToken, SF('demo-2'))).status, (await me(old.accessToken)).status);
      const fresh = (await signIn()).json.data;
      const renewed = (await refresh(old.refreshToken)).json.data;
      statuses.push((await logout(renewed.refreshToken)).status, (await me(ctx.customerToken)).status, (await me(old.accessToken)).status, (await refresh(old.refreshToken)).status);
      statuses.push((await me(renewed.accessToken)).status, (await logout(old.accessToken)).status, (await me(fresh.accessToken)).status, (await refresh(fresh.refreshToken)).status);
      statuses.push((await logout(fresh.accessToken)).status, (await refresh(fresh.refreshToken)).status, (await me(old.accessToken)).status);
      return { ok: statuses.join() === '401,404,200,200,401,401,401,401,200,200,200,200,401,401', detail: statuses.join() };
    });

    test('super-admin: monitoring read-only, custom domain 501, tanpa bukti file', async () => {
      const token = need(ctx.super?.token, 'super token');
      const summary = await request('GET', '/api/super-admin/monitoring/summary', { token });
      const stSum = expectStatus(summary, 200);
      if (!stSum.ok) return stSum;
      const orders = await request('GET', '/api/super-admin/monitoring/orders', { token });
      const stList = expectStatus(orders, 200);
      if (!stList.ok) return stList;
      const found = (orders.json.data || []).some((o) => o.id === ctx.order1.orderId);
      const detail = await request('GET', `/api/super-admin/monitoring/orders/${ctx.order1.orderId}`, { token });
      const stD = expectStatus(detail, 200);
      if (!stD.ok) return stD;
      const detailText = JSON.stringify(detail.json.data || {});
      const noProofFile = !detailText.includes('proofUrl') && !detailText.includes('fileUrl') && !('proofs' in (detail.json.data || {}));
      const customDomain = await request('POST', `/api/super-admin/tenants/${need(ctx.tenantA, 'tenantA')}/domains`, {
        token,
        body: { hostname: 'custom.example.id', type: 'CUSTOM' },
      });
      const stCd = expectStatus(customDomain, 501);
      const superWrite = await request('POST', `/api/admin/orders/${ctx.order1.orderId}/ready`, { token });
      const stWrite = expectStatus(superWrite, 403);
      return { ok: found && noProofFile && stCd.ok && stWrite.ok, detail: found && noProofFile && stCd.ok && stWrite.ok ? '' : 'monitoring gagal' };
    });

    test('admin: nonaktifkan menu custom menghilangkan dari katalog; super admin nonaktifkan Toko', async () => {
      const adminToken = need(ctx.tenantAdmin?.token, 'admin A token');
      const superToken = need(ctx.super?.token, 'super token');
      const delCustom = await request('DELETE', `/api/admin/custom-menus/${need(ctx.customMenuA, 'customMenuA')}`, { token: adminToken });
      const stDel = expectStatus(delCustom, 200);
      if (!stDel.ok) return stDel;
      const cat1 = await request('GET', '/api/storefront/catalog', { headers: SF('harness-a') });
      const hiddenCustom = !(cat1.json?.data || []).some((i) => i.menuId === ctx.customMenuA);
      const stillGlobal = (cat1.json?.data || []).some((i) => i.menuId === ctx.globalMenuA);
      const delStore = await request('DELETE', `/api/super-admin/stores/${need(ctx.storeId, 'storeId')}`, { token: superToken });
      if (!expectStatus(delStore, 200).ok) return { ok: false, detail: 'delete store gagal' };
      const cat2 = await request('GET', '/api/storefront/catalog', { headers: SF('harness-a') });
      const hiddenStoreMenu = (cat2.json?.data || []).length === 0;
      const reactivate = await request('PATCH', `/api/super-admin/stores/${ctx.storeId}`, { token: superToken, body: { isActive: true } });
      if (!expectStatus(reactivate, 200).ok) return { ok: false, detail: 'reactivate store gagal' };
      const cat3 = await request('GET', '/api/storefront/catalog', { headers: SF('harness-a') });
      const back = (cat3.json?.data || []).some((i) => i.menuId === ctx.globalMenuA);
      return { ok: hiddenCustom && stillGlobal && hiddenStoreMenu && back, detail: hiddenCustom && stillGlobal && hiddenStoreMenu && back ? '' : 'filter katalog gagal' };
    });

    test('reports: GET /api/admin/reports/summary sesuai PM v2.1 (status, rejastiper, self, tanpa PII/ekspor)', async () => {
      const adminToken = need(ctx.demoAdmin?.token, 'demo admin token');
      const reports = await request('GET', '/api/admin/reports/summary', { token: adminToken });
      const st = expectStatus(reports, 200);
      if (!st.ok) return st;
      const d = reports.json.data;
      const statusKeys = Object.keys(d.orders?.byStatus || {});
      const byStatusOk =
        d.orders?.total === 7 &&
        statusKeys.length === 7 &&
        d.orders?.byStatus?.COMPLETED === 2 &&
        d.orders?.byStatus?.FAILED_EXPIRED === 1 &&
        d.orders?.byStatus?.WAITING_PAYMENT === 3 &&
        d.orders?.byStatus?.READY_TO_PROCESS === 1 &&
        d.orders?.byStatus?.PAYMENT_VERIFIED === 0 &&
        d.orders?.byStatus?.IN_PROCESS === 0 &&
        d.orders?.byStatus?.PURCHASE_PROOF_UPLOADED === 0 &&
        d.orders?.completedGrandTotal === 75000 &&
        d.orders?.completedJastipTotal === 15000;
      const rangeOk = d.range?.timezone === 'Asia/Jakarta' && /^\d{4}-\d{2}-\d{2}$/.test(d.range?.from) && /^\d{4}-\d{2}-\d{2}$/.test(d.range?.to);
      const rejList = d.rejastipers || [];
      const rejDemo = rejList.find((r) => r.name === 'Re-Jastiper Demo');
      const rejB = rejList.find((r) => r.name === 'Re B');
      const released = rejList.find((r) => r.name === 'Pelaksana Awal');
      const rejOk =
        released?.completedOrders === 0 && released?.activeOrders === 0 &&
        rejDemo?.completedOrders === 1 &&
        rejDemo?.activeOrders === 1 &&
        typeof rejDemo?.lastActiveAt === 'string' &&
        rejB?.completedOrders === 0 &&
        rejB?.activeOrders === 0 &&
        rejB?.lastActiveAt === null &&
        rejList.every((row, idx) => idx === 0 || rejList[idx - 1].completedOrders >= row.completedOrders);
      const selfOk = d.self?.completedOrders === 1 && d.self?.activeOrders === 0 && typeof d.self?.lastActiveAt === 'string';
      const noExtras =
        !('summary' in d) &&
        !('series' in d) &&
        !('topMenus' in d) &&
        !('topStores' in d) &&
        !('customerName' in d) &&
        !JSON.stringify(d).includes('Harness Customer') &&
        !JSON.stringify(d).includes('081234567890');
      if (!byStatusOk || !rangeOk || !rejOk || !selfOk || !noExtras) {
        return { ok: false, detail: JSON.stringify({ byStatusOk, rangeOk, rejOk, selfOk, noExtras, d }) };
      }

      const otherTenant = await request('GET', '/api/admin/reports/summary', { token: need(ctx.tenantAdmin?.token, 'admin A token') });
      const stO = expectStatus(otherTenant, 200);
      if (!stO.ok) return stO;
      const isolated =
        otherTenant.json.data.orders?.total === 0 &&
        otherTenant.json.data.rejastipers?.length === 0 &&
        otherTenant.json.data.self?.completedOrders === 0 &&
        otherTenant.json.data.self?.lastActiveAt === null;

      const rejDenied = await request('GET', '/api/admin/reports/summary', { token: need(ctx.rejDemo?.token, 'rejDemo token') });
      const stR = expectStatus(rejDenied, 403);
      if (!stR.ok) return stR;
      const superDenied = await request('GET', '/api/admin/reports/summary', { token: need(ctx.super?.token, 'super token') });
      const stS = expectStatus(superDenied, 403);
      if (!stS.ok) return stS;

      const badDate = await request('GET', '/api/admin/reports/summary?from=bukan-tanggal', { token: adminToken });
      const stBad = expectStatus(badDate, 400);
      if (!stBad.ok) return stBad;
      const reverse = await request('GET', '/api/admin/reports/summary?from=2026-12-30&to=2026-12-01', { token: adminToken });
      const stRev = expectStatus(reverse, 400);
      if (!stRev.ok) return stRev;

      const noRoot = await request('GET', '/api/admin/reports', { token: adminToken });
      if (!expectStatus(noRoot, 404).ok) return { ok: false, detail: `root reports ${noRoot.status}` };
      const noExport = await request('GET', '/api/admin/reports/export', { token: adminToken });
      if (!expectStatus(noExport, 404).ok) return { ok: false, detail: `export reports ${noExport.status}` };

      return { ok: isolated, detail: isolated ? '' : 'isolasi laporan tenant A gagal' };
    });

    test('keamanan: response user/member/tenant tidak membocorkan passwordHash', async () => {
      const superToken = need(ctx.super?.token, 'super token');
      const adminToken = need(ctx.demoAdmin?.token, 'demo admin token');
      const responses = await Promise.all([
        request('GET', '/api/super-admin/users', { token: superToken }),
        request('GET', `/api/super-admin/tenants/${need(ctx.tenantA, 'tenantA')}`, { token: superToken }),
        request('GET', '/api/admin/members?role=RE_JASTIPER', { token: adminToken }),
        request('GET', '/api/auth/me', { token: adminToken }),
      ]);
      const leaky = responses.filter((res) => JSON.stringify(res.json || '').includes('passwordHash'));
      return { ok: leaky.length === 0, detail: leaky.length ? `${leaky.length} response bocor` : '' };
    });

    test('paralel: verify/reject dan pool/manual hanya satu pemenang', async () => {
      const token = ctx.demoAdmin.token;
      const created = await request('POST', '/api/storefront/orders', {
        headers: SF('demo'), body: { attemptKey: randomBytes(32).toString('hex'), items: [{ menuId: ctx.demoMenuId, quantity: 1 }], customer: { name: 'Uji Paralel', phone: '081211112222' } },
      });
      if (created.status !== 201) return expectStatus(created, 201);
      const { orderId, accessToken } = created.json.data;
      const form = new FormData();
      form.append('proof', pngBlob(), 'proof.png');
      form.append('senderName', 'Pengirim');
      const paid = await request('POST', `/api/storefront/orders/${accessToken}/payments`, { headers: SF('demo'), form });
      if (paid.status !== 201) return expectStatus(paid, 201);
      const path = `/api/admin/orders/${orderId}`;
      const payment = `${path}/payments/${paid.json.data.id}`;
      const verify = () => request('POST', `${payment}/verify`, { token });
      const [verified, rejected] = await Promise.all([verify(), request('POST', `${payment}/reject`, { token, body: { reason: 'Tidak cocok' } })]);
      const current = (await request('GET', path, { token })).json.data;
      const ok = verified.status === 200
        ? rejected.status === 409 && current.status === 'PAYMENT_VERIFIED' && current.receipt && current.resi && current.latestPayment.status === 'VERIFIED' && !current.latestPayment.rejectedAt
        : verified.status === 409 && rejected.status === 200 && current.status === 'WAITING_PAYMENT' && !current.receipt && !current.resi && current.latestPayment.status === 'REJECTED' && !current.latestPayment.verifiedAt;
      if (!ok) return { ok: false, detail: `verify=${verified.status} reject=${rejected.status}` };
      if (rejected.status === 200) {
        const retry = new FormData();
        retry.append('proof', pngBlob(), 'retry.png');
        retry.append('senderName', 'Pengirim');
        const added = await request('POST', `/api/storefront/orders/${accessToken}/payments`, { headers: SF('demo'), form: retry });
        if (added.status !== 201) return expectStatus(added, 201);
        const accepted = await request('POST', `${path}/payments/${added.json.data.id}/verify`, { token });
        if (accepted.status !== 200) return expectStatus(accepted, 200);
      }
      const ready = await request('POST', `${path}/ready`, { token });
      if (ready.status !== 200) return expectStatus(ready, 200);
      const [claim, assign] = await Promise.all([
        request('POST', `/api/rejastiper/pool/${orderId}/claim`, { token: ctx.rejDemo.token }),
        request('POST', `${path}/assign`, { token, body: { assigneeUserId: ctx.rejDemo.userId } }),
      ]);
      const final = (await request('GET', path, { token })).json.data;
      const won = (claim.status === 201 && assign.status === 409) || (claim.status === 409 && assign.status === 200);
      return { ok: won && final.assignments.length === 1 && final.assignments[0].status === 'ACTIVE' &&
        final.assignments[0].source === (claim.status === 201 ? 'POOL_CLAIM' : 'MANUAL_ASSIGN'), detail: `claim=${claim.status} assign=${assign.status}` };
    });

    test('membership: suspend dan assign paralel tidak menyisakan pelaksana nonaktif', async () => {
      const token = ctx.demoAdmin.token;
      const members = await request('GET', '/api/admin/members?role=RE_JASTIPER', { token });
      const member = need(members.json.data.find(m => m.user?.name === 'Pelaksana Awal'), 'Pelaksana Awal');
      const path = `/api/admin/orders/${ctx.order4.orderId}`;
      const order = (await request('GET', path, { token })).json.data;
      const expectedAssignmentId = order.assignments.find(a => a.status === 'ACTIVE').id;
      const change = status => request('PATCH', `/api/admin/members/${member.id}`, { token, body: { status } });
      const assign = () => request('POST', `${path}/assign`, { token, body: { assigneeUserId: member.userId, expectedAssignmentId } });
      const [suspend, assigned] = await Promise.all([change('SUSPENDED'), assign()]);
      const after = (await request('GET', path, { token })).json.data;
      const active = after.assignments.filter(a => a.status === 'ACTIVE');
      const current = (await request('GET', '/api/admin/members', { token })).json.data.find(m => m.id === member.id);
      const won = assigned.status === 200;
      const ok = active.length === 1 && (won
        ? suspend.status === 409 && current.status === 'ACTIVE' && active[0].assignee.id === member.userId && (await change('REMOVED')).status === 409
        : suspend.status === 200 && assigned.status === 400 && current.status === 'SUSPENDED' && active[0].id === expectedAssignmentId && (await assign()).status === 400);
      return { ok, detail: `suspend=${suspend.status} assign=${assigned.status}` };
    });

    test('membership: undangan lintas tenant, HP anggota, suspend lokal tanpa status global', async () => {
      const token = ctx.tenantAdmin.token;
      const invited = await request('POST', '/api/admin/rejastipers', { token, body: { email: REJ_EMAIL } });
      if (invited.status !== 201) return expectStatus(invited, 201);
      const id = invited.json.data.id;
      const list = await request('GET', '/api/admin/members?role=RE_JASTIPER', { token });
      const foreign = await request('PATCH', `/api/admin/members/${id}`, { token: ctx.demoAdmin.token, body: { status: 'SUSPENDED' } });
      const suspended = await request('PATCH', `/api/admin/members/${id}`, { token, body: { status: 'SUSPENDED' } });
      const original = await request('GET', '/api/rejastiper/orders', { token: ctx.rejDemo.token });
      ctx.invitedId = id;
      const rows = [invited.json.data, list.json.data.find(m => m.id === id), suspended.json.data];
      const ok = foreign.status === 404 && original.status === 401 && suspended.status === 200 &&
        rows.every((m, i) => m?.status === (i === 2 ? 'SUSPENDED' : 'ACTIVE') && m.user?.phone &&
          m.user.email === REJ_EMAIL && !('status' in m.user) && !('platformRole' in m.user));
      return { ok, detail: ok ? '' : 'Data anggota atau isolasi suspend salah' };
    });

    test('sesi staff: token tanpa versi dan token lintas role ditolak', async () => {
      const { userId, tenantId } = ctx.rejDemo;
      const { data: fresh } = await login(REJ_EMAIL, DEMO_PASSWORD);
      const live = await request('POST', '/api/auth/select-tenant', { token: fresh.selectionToken, body: { tenantId } });
      if (live.status !== 200) return expectStatus(live, 200);
      const version = JSON.parse(Buffer.from(live.json.data.accessToken.split('.')[1], 'base64url')).sessionVersion;
      const sign = payload => {
        const encode = value => Buffer.from(JSON.stringify(value)).toString('base64url');
        const data = `${encode({ alg: 'HS256' })}.${encode({ kind: 'staff', userId, platformRole: 'MEMBER',
          activeTenantId: tenantId, membershipRole: 'RE_JASTIPER', exp: Math.floor(Date.now() / 1000) + 600, ...payload })}`;
        return `${data}.${createHmac('sha256', backend.env.JWT_SECRET).update(data).digest('base64url')}`;
      };
      const checks = await Promise.all([
        request('GET', '/api/rejastiper/orders', { token: sign({ type: 'access' }) }),
        request('POST', '/api/auth/refresh', { body: { refreshToken: sign({ type: 'refresh' }) } }),
        request('POST', '/api/auth/select-tenant', { token: sign({ type: 'select' }), body: { tenantId } }),
        request('GET', '/api/super-admin/tenants', { token: live.json.data.accessToken }),
        request('GET', '/api/rejastiper/orders', { token: sign({ type: 'access', sessionVersion: version, platformRole: 'SUPER_ADMIN' }) }),
      ]);
      return { ok: checks.map(r => r.status).join() === '401,401,401,403,401', detail: checks.map(r => r.status).join() };
    });

    test('membership: suspend, remove dan logout mencabut semua token setelah reaktivasi', async () => {
      const change = status => request('PATCH', `/api/admin/members/${ctx.invitedId}`, { token: ctx.tenantAdmin.token, body: { status } });
      const select = token => request('POST', '/api/auth/select-tenant', { token, body: { tenantId: ctx.rejDemo.tenantId } });
      const fresh = async () => {
        const { data } = await login(REJ_EMAIL, DEMO_PASSWORD);
        const result = (await select(data.selectionToken)).json.data;
        ctx.rejDemo = { ...ctx.rejDemo, token: result.accessToken, refresh: result.refreshToken, selection: data.selectionToken };
        ctx.rejTwo.token = (await request('POST', '/api/auth/select-tenant', {
          token: result.accessToken, body: { tenantId: data.memberships.find(m => m.tenant.slug === 'demo-2').tenantId },
        })).json.data.accessToken;
      };
      for (const status of ['SUSPENDED', 'REMOVED', 'logout']) {
        const { token, refresh, selection } = ctx.rejDemo;
        const logout = () => request('POST', '/api/auth/logout', { token: refresh });
        if (status === 'logout') {
          if ((await logout()).status !== 200) return { ok: false, detail: status };
        } else {
          if (status === 'REMOVED' && (await change(status)).status !== 200) return { ok: false, detail: status };
          if ((await change('ACTIVE')).status !== 200) return { ok: false, detail: status };
        }
        const stale = await Promise.all([
          request('GET', '/api/auth/me', { token }), request('GET', '/api/auth/me', { token: ctx.rejTwo.token }),
          request('POST', '/api/auth/refresh', { body: { refreshToken: refresh } }), select(selection), select(token),
        ]);
        if (!stale.every(r => r.status === 401)) return { ok: false, detail: status };
        await fresh();
        if (status === 'logout') await logout();
        if ((await request('GET', '/api/auth/me', { token: ctx.rejDemo.token })).status !== 200) return { ok: false, detail: 'Login baru gagal' };
      }
      return { ok: true };
    });

    test('suspend global: konflik, cabut darurat, isolasi tenant dan pemulihan order', async () => {
      const token = ctx.super.token;
      const orderPath = `/api/admin/orders/${ctx.order4.orderId}`;
      const admin = ctx.demoAdmin.token;
      const current = (await request('GET', orderPath, { token: admin })).json.data;
      const active = current.assignments.find(a => a.status === 'ACTIVE');
      if (active.assignee.id !== ctx.rejDemo.userId) {
        const assigned = await request('POST', `${orderPath}/assign`, { token: admin, body: {
          assigneeUserId: ctx.rejDemo.userId, expectedAssignmentId: active.id,
        } });
        if (assigned.status !== 200) return expectStatus(assigned, 200);
      }
      const started = await request('POST', `/api/rejastiper/orders/${ctx.order4.orderId}/start`, { token: ctx.rejDemo.token });
      if (started.status !== 200) return expectStatus(started, 200);
      const path = `/api/super-admin/users/${ctx.rejDemo.userId}`;
      const suspend = emergency => request('PATCH', path, { token, body: { status: 'SUSPENDED', emergency } });
      const blocked = await suspend(false);
      if (blocked.status !== 409 || blocked.json.error.code !== 'ACTIVE_ASSIGNMENTS') return { ok: false, detail: 'Konflik global tidak terdeteksi' };
      const before = await request('GET', '/api/rejastiper/orders', { token: ctx.rejDemo.token });
      const revoked = await suspend(true);
      const denied = await Promise.all([ctx.rejDemo, ctx.rejTwo].map(r => request('GET', '/api/rejastiper/orders', { token: r.token })));
      const loginDenied = await login(REJ_EMAIL, DEMO_PASSWORD);
      const after = await request('GET', '/api/admin/orders', { token: admin });
      const other = (await request('GET', '/api/admin/members', { token: admin })).json.data.find(m => m.user?.name === 'Re B');
      const resume = await request('POST', `${orderPath}/assign`, { token: admin, body: { assigneeUserId: other.userId } });
      if (resume.status !== 200 || resume.json.data.status !== 'IN_PROCESS' ||
          !resume.json.data.assignments.some(a => a.releaseReason === 'ACCOUNT_SUSPENDED') ||
          !resume.json.data.assignments.some(a => a.status === 'ACTIVE' && a.assignee.id === other.userId)) {
        return { ok: false, detail: 'Pemulihan order gagal' };
      }
      const ok = before.status === 200 && revoked.status === 200 && revoked.json.data.status === 'SUSPENDED' &&
        denied.every(r => r.status === 401) && loginDenied.res.status === 403 && after.status === 200 &&
        after.json.data.every(o => o.activeAssignment?.assignee?.id !== ctx.rejDemo.userId);
      return { ok, detail: ok ? '' : 'Akses atau penugasan tidak dicabut' };
    });

    test('reaktivasi: sesi lama tetap dicabut, login baru berhasil, promosi tidak melewati membership', async () => {
      const { userId, tenantId, selection, refresh } = ctx.rejDemo;
      const patch = body => request('PATCH', `/api/super-admin/users/${userId}`, { token: ctx.super.token, body });
      const check = async (access, refreshToken, select) => {
        const results = await Promise.all([
          request('GET', '/api/rejastiper/orders', { token: access }),
          request('GET', '/api/auth/me', { token: access }),
          request('POST', '/api/auth/refresh', { body: { refreshToken } }),
          ...[access, select].map(token => request('POST', '/api/auth/select-tenant', { token, body: { tenantId } })),
        ]);
        return results.every(r => r.status === 401);
      };
      if ((await patch({ status: 'ACTIVE' })).status !== 200 || !await check(ctx.rejDemo.token, refresh, selection)) {
        return { ok: false, detail: 'Sesi darurat masih berlaku' };
      }
      const fresh = await login(REJ_EMAIL, DEMO_PASSWORD);
      const selected = await request('POST', '/api/auth/select-tenant', { token: fresh.data.selectionToken, body: { tenantId } });
      if (selected.status !== 200) return expectStatus(selected, 200);
      const { accessToken, refreshToken } = selected.json.data;
      const plain = await patch({ status: 'SUSPENDED' });
      const reactivated = await patch({ status: 'ACTIVE' });
      if (plain.status !== 200 || reactivated.status !== 200 || !await check(accessToken, refreshToken, fresh.data.selectionToken)) {
        return { ok: false, detail: 'Sesi suspend biasa masih berlaku' };
      }
      const blocked = await patch({ platformRole: 'SUPER_ADMIN' });
      const suspended = await patch({ status: 'SUSPENDED', platformRole: 'SUPER_ADMIN' });
      const activation = await patch({ status: 'ACTIVE' });
      const restore = await patch({ status: 'ACTIVE', platformRole: 'MEMBER' });
      const newLogin = await login(REJ_EMAIL, DEMO_PASSWORD);
      const ok = blocked.status === 409 && suspended.status === 200 && activation.status === 409 && restore.status === 200 &&
        await check(accessToken, refreshToken, fresh.data.selectionToken) && newLogin.res.status === 200 && Boolean(newLogin.data.selectionToken);
      return { ok, detail: ok ? '' : 'Sesi lama atau konflik role tidak ditolak' };
    });

    test('log: token order, query, header dan body tidak dicatat', async () => {
      const marker = 'PRIVATE_TEST_MARKER';
      const res = await request('GET', `/api/storefront/orders/${marker}?sig=${marker}`, {
        headers: { ...SF('demo'), Referer: `https://example.test/${marker}` }, token: marker,
      });
      await request('POST', '/api/auth/login', { body: { email: marker } });
      const ok = res.status === 404 && !backend.logs.includes(marker) && !backend.logs.includes(ctx.order1.accessToken);
      return { ok, detail: ok ? '' : 'Log memuat data sensitif' };
    });

    test('Super Admin: suspend dan demosi paralel menyisakan satu akun yang bisa login', async () => {
      const email = 'second-super@harness.test';
      const created = await request('POST', '/api/super-admin/users', {
        token: ctx.super.token, body: { name: 'Super Kedua', email, password: HARNESS_PASSWORD, platformRole: 'SUPER_ADMIN' },
      });
      if (created.status !== 201) return expectStatus(created, 201);
      const second = await login(email, HARNESS_PASSWORD);
      if (second.res.status !== 200) return expectStatus(second.res, 200);
      const [a, b] = await Promise.all([
        request('PATCH', `/api/super-admin/users/${ctx.super.user.id}`, { token: ctx.super.token, body: { status: 'SUSPENDED' } }),
        request('PATCH', `/api/super-admin/users/${created.json.data.id}`, { token: second.data.accessToken, body: { platformRole: 'MEMBER' } }),
      ]);
      const remaining = a.status === 200 ? await login(email, HARNESS_PASSWORD) : await login(SUPER_EMAIL, DEMO_PASSWORD);
      const loser = a.status === 200 ? b : a;
      ctx.remainingSuper = remaining.data.accessToken;
      const ok = [a.status, b.status].sort().join() === '200,409' && loser.json?.error?.code === 'LAST_SUPER_ADMIN' &&
        remaining.res.status === 200 && remaining.data.user?.platformRole === 'SUPER_ADMIN';
      return { ok, detail: `suspend=${a.status}, demote=${b.status}, login=${remaining.res.status}` };
    });

    test('checkout: total nol dan di atas Int ditolak, batas sah diterima', async () => {
      const token = ctx.demoAdmin.token;
      const setFee = jastipFeePerItem => request('PATCH', '/api/admin/tenant', { token, body: { jastipFeePerItem } });
      const create = async price => (await request('POST', '/api/admin/custom-menus', {
        token, body: { name: `Batas ${price}`, price },
      })).json.data.id;
      const post = items => request('POST', '/api/storefront/orders', {
        headers: SF('demo'), body: { attemptKey: randomBytes(32).toString('hex'), items, customer: { name: 'Batas', phone: '081234567890' } },
      });
      const line = (menuId, quantity = 1) => ({ menuId, quantity });
      if ((await setFee(0)).status !== 200) return { ok: false, detail: 'Fee nol gagal' };
      const zero = await create(0);
      const one = await create(1);
      const high = await create(100000000);
      const rest = await create(47483647);
      const max = [line(high, 21), line(rest)];
      const results = [await post([line(zero)]), await post([line(one)]), await post(max), await post([...max, line(one)]), await post(Array(100).fill(line(one)))];
      const statuses = results.map(r => r.status).join();
      return { ok: statuses === '400,201,201,400,201' && results[2].json.data.grandTotal === 2147483647, detail: statuses };
    });

    test('password baru: batas 72 byte UTF-8 untuk customer dan semua role staff', async () => {
      const cases = [
        ['/api/storefront/auth/register', { headers: SF('demo') }, { name: 'Batas', phone: '081200009999' }],
        ['/api/admin/rejastipers', { token: ctx.demoAdmin.token }, { email: 'bytes-rj@harness.test', name: 'Batas RJ' }],
        ...['MEMBER', 'SUPER_ADMIN'].map(platformRole => ['/api/super-admin/users', { token: ctx.remainingSuper }, {
          email: `bytes-${platformRole}@harness.test`, name: 'Batas Staff', platformRole,
        }]),
      ];
      for (const [path, options, body] of cases) {
        const post = password => request('POST', path, { ...options, body: { ...body, password } });
        const limit = 'é'.repeat(36);
        for (const input of [limit + 'a', 'a'.repeat(73)]) {
          const rejected = await post(input);
          if (rejected.status !== 400) return expectStatus(rejected, 400, `${path} >72 byte`);
        }
        const accepted = await post(limit);
        if (accepted.status !== 201) return expectStatus(accepted, 201, path);
      }
      return { ok: true };
    });
    test('storefront: access token tidak valid → 404', async () => {
      const res = await request('GET', '/api/storefront/orders/token-tidak-valid', { headers: SF('demo') });
      return expectStatus(res, 404);
    });

    if (!(await backend.start())) {
      reporter.fail('api: backend boots', backend.crashLine());
      return;
    }

    try {
      for (const t of tests) {
        if (backend.restarts > 25) {
          reporter.fail(t.name, 'aborted: too many server crashes in this run');
          continue;
        }
        if (!backend.alive) {
          const restarted = await backend.ensureRunning();
          if (!restarted) {
            reporter.fail(t.name, `backend failed to restart: ${backend.crashLine()}`);
            continue;
          }
        }
        let outcome;
        try {
          outcome = await t.fn();
        } catch (error) {
          outcome = { ok: false, detail: String(error?.message || error) };
        }
        await delay(120);
        if (!backend.alive) {
          const prefix = outcome.detail ? `${outcome.detail}; ` : '';
          outcome = { ok: false, detail: `${prefix}server crashed: ${backend.crashLine()}` };
        }
        if (outcome.ok) reporter.pass(t.name, outcome.detail || '');
        else reporter.fail(t.name, outcome.detail || '');
      }
    } finally {
      await backend.stop();
    }
  } finally {
    await cleanup();
  }
}
