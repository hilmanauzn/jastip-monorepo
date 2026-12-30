import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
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

const SUPER_EMAIL = 'admin@demo.com';
const SUPER_PASSWORD = 'password123';
const USER_PASSWORD = 'harness123';

function snippet(res) {
  if (!res || res.status === 0) return res?.error ? `(${res.error})` : '';
  const json = res.json;
  if (json && typeof json === 'object') {
    const msg = json.error || json.message;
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
    this.child = spawn(this.bin, ['src/index.ts'], {
      cwd: BACKEND_DIR,
      env: { ...process.env, ...this.env },
      stdio: ['ignore', 'pipe', 'pipe'],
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

/**
 * Boot the API against a throwaway SQLite copy of the Postgres schema and
 * exercise auth, RBAC, tenant isolation, and core CRUD flows.
 */
export async function runApi(reporter, { keep = false } = {}) {
  const sharedDist = path.join(SHARED_DIR, 'dist', 'index.js');
  const authDist = path.join(ROOT, 'packages', 'auth', 'dist', 'index.js');
  if (!existsSync(sharedDist) || !existsSync(authDist)) {
    reporter.skip('api layer', 'shared packages not built — run the build layer first');
    return;
  }

  const prismaBin = binPath('prisma', SHARED_DIR, BACKEND_DIR);
  const tsxShared = binPath('tsx', SHARED_DIR);
  const tsxBackend = binPath('tsx', BACKEND_DIR);

  const tmpDir = mkdtempSync(path.join(os.tmpdir(), 'jastip-harness-'));
  const dbUrl = `file:${path.join(tmpDir, 'harness.db')}`;
  let tempClientTouched = false;

  const cleanup = async () => {
    if (tempClientTouched || existsSync(TEMP_SCHEMA)) {
      await run(prismaBin, ['generate', '--schema', REAL_SCHEMA], {
        cwd: SHARED_DIR,
        timeout: 90_000,
        env: { DATABASE_URL: process.env.DATABASE_URL || 'postgresql://harness:harness@localhost:5432/harness' },
      });
      tempClientTouched = false;
    }
    rmSync(TEMP_SCHEMA, { force: true });
    if (!keep) rmSync(tmpDir, { recursive: true, force: true });
  };

  try {
    // 1. SQLite copy of the single source-of-truth Prisma schema.
    const schema = readFileSync(REAL_SCHEMA, 'utf8');
    if (!/provider\s*=\s*"postgresql"/.test(schema)) {
      reporter.fail('api: prepare harness schema', 'provider = "postgresql" not found in packages/shared-types/prisma/schema.prisma');
      return;
    }
    writeFileSync(TEMP_SCHEMA, schema.replace(/provider\s*=\s*"postgresql"/, 'provider = "sqlite"'));
    tempClientTouched = true;
    const schemaEnv = { DATABASE_URL: dbUrl };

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

    // 2. Start backend.
    const port = await freePort();
    const baseUrl = `http://127.0.0.1:${port}`;
    const backend = new Backend({
      bin: tsxBackend,
      baseUrl,
      env: {
        DATABASE_URL: dbUrl,
        JWT_SECRET: 'harness-secret-change-me',
        CORS_ORIGIN: 'http://localhost:3000',
        PORT: String(port),
        NODE_ENV: 'test',
        NEXT_PUBLIC_API_URL: baseUrl,
      },
    });

    const api = (method, pathname, opts = {}) => http(baseUrl + pathname, { method, ...opts });
    const login = async (email, password) => {
      const res = await api('POST', '/auth/login', { body: { email, password } });
      if (res.status !== 200) return { res, data: {} };
      return { res, data: res.json?.data || {} };
    };

    const ctx = {};
    const tests = [];
    const test = (name, fn) => tests.push({ name, fn });

    // ── health & auth basics ───────────────────────────────────────────
    test('health: GET /health → 200 ok', async () => {
      const res = await api('GET', '/health');
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      return { ok: res.json?.status === 'ok', detail: res.json?.status === 'ok' ? '' : snippet(res) };
    });

    test('auth: login dengan password salah ditolak (401)', async () =>
      expectStatus(await api('POST', '/auth/login', { body: { email: SUPER_EMAIL, password: 'wrong-password' } }), 401)
    );

    const anonCases = [
      ['GET', '/api/tenants'],
      ['GET', '/api/users'],
      ['GET', '/api/restaurants'],
      ['GET', '/api/menu'],
      ['GET', '/api/orders'],
      ['GET', '/api/customers'],
      ['GET', '/api/settings'],
      ['GET', '/api/jastip-rules/tenant'],
      ['GET', '/api/analytics/sales'],
      ['POST', '/api/tenants', { name: 'Anon', slug: 'anon-anon' }],
      ['PATCH', '/api/settings', { tagline: 'x' }],
    ];
    for (const [method, p, body] of anonCases) {
      test(`auth: anonim ${method} ${p} ditolak 401/403`, async () =>
        expectStatus(await api(method, p, { body }), [401, 403], 'unauthenticated')
      );
    }

    test('auth: super admin login → access + refresh token', async () => {
      const { res, data } = await login(SUPER_EMAIL, SUPER_PASSWORD);
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      ctx.super = { token: data.accessToken, refresh: data.refreshToken, user: data.user };
      const ok = Boolean(data.accessToken && data.refreshToken && data.user);
      return { ok, detail: ok ? '' : 'response missing token/user' };
    });

    test('auth: GET /auth/me → super admin, tanpa passwordHash', async () => {
      const token = need(ctx.super?.token, 'super admin token (login gagal)');
      const res = await api('GET', '/auth/me', { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const u = res.json?.data || {};
      const ok = u.email === SUPER_EMAIL && u.role === 'SUPER_ADMIN' && !('passwordHash' in u);
      return { ok, detail: ok ? '' : `got ${JSON.stringify({ email: u.email, role: u.role })}` };
    });

    test('auth: refresh token menghasilkan access token valid', async () => {
      const refreshToken = need(ctx.super?.refresh, 'refresh token (login gagal)');
      const res = await api('POST', '/auth/refresh', { body: { refreshToken } });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const token = res.json?.data?.accessToken;
      if (!token) return { ok: false, detail: 'response missing accessToken' };
      return expectStatus(await api('GET', '/auth/me', { token }), 200);
    });

    // ── tenants & users setup ─────────────────────────────────────────
    test('tenants: super admin list memuat tenant demo', async () => {
      const token = need(ctx.super?.token, 'super admin token');
      const res = await api('GET', '/api/tenants', { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const slugs = (res.json?.data || []).map((t) => t.slug);
      return { ok: slugs.includes('demo'), detail: slugs.includes('demo') ? '' : `slugs: ${slugs.join(',') || '(empty)'}` };
    });

    test('tenants: super admin membuat tenant A & B', async () => {
      const token = need(ctx.super?.token, 'super admin token');
      const a = await api('POST', '/api/tenants', { token, body: { name: 'Harness A', slug: 'harness-a' } });
      const sa = expectStatus(a, 201, 'tenant A');
      if (!sa.ok) return sa;
      const b = await api('POST', '/api/tenants', { token, body: { name: 'Harness B', slug: 'harness-b' } });
      const sb = expectStatus(b, 201, 'tenant B');
      if (!sb.ok) return sb;
      ctx.tenantA = a.json?.data?.id;
      ctx.tenantB = b.json?.data?.id;
      const ok = Boolean(ctx.tenantA && ctx.tenantB);
      return { ok, detail: ok ? '' : 'response missing tenant id' };
    });

    test('users: super admin membuat ADMIN_TENANT & STAFF per tenant', async () => {
      const token = need(ctx.super?.token, 'super admin token');
      const tA = need(ctx.tenantA, 'tenant A (create gagal)');
      const tB = need(ctx.tenantB, 'tenant B (create gagal)');
      const specs = [
        ['adminA', { tenantId: tA, role: 'ADMIN_TENANT', email: 'admin-a@harness.test', name: 'Admin A' }],
        ['staffA', { tenantId: tA, role: 'STAFF', email: 'staff-a@harness.test', name: 'Staff A' }],
        ['adminB', { tenantId: tB, role: 'ADMIN_TENANT', email: 'admin-b@harness.test', name: 'Admin B' }],
      ];
      ctx.users = {};
      for (const [key, spec] of specs) {
        const res = await api('POST', '/api/users', { token, body: { ...spec, password: USER_PASSWORD } });
        const st = expectStatus(res, 201, spec.email);
        if (!st.ok) return st;
        ctx.users[key] = res.json?.data;
      }
      return { ok: true };
    });

    test('users: user baru bisa login dengan role yang benar', async () => {
      ctx.tokens = {};
      const accounts = [
        ['adminA', 'admin-a@harness.test', 'ADMIN_TENANT'],
        ['staffA', 'staff-a@harness.test', 'STAFF'],
        ['adminB', 'admin-b@harness.test', 'ADMIN_TENANT'],
      ];
      for (const [key, email, role] of accounts) {
        const { res, data } = await login(email, USER_PASSWORD);
        const st = expectStatus(res, 200, email);
        if (!st.ok) return st;
        if (!data.accessToken || data.user?.role !== role) {
          return { ok: false, detail: `${email}: role ${data.user?.role ?? 'unknown'}` };
        }
        ctx.tokens[key] = data.accessToken;
      }
      return { ok: true };
    });

    test('users: filter role server-side (role=STAFF)', async () => {
      const token = need(ctx.super?.token, 'super admin token');
      const tA = need(ctx.tenantA, 'tenant A');
      const res = await api('GET', `/api/users?tenantId=${tA}&role=STAFF`, { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const list = res.json?.data || [];
      const ok = list.length > 0 && list.every((u) => u.role === 'STAFF') && list.some((u) => u.email === 'staff-a@harness.test');
      return { ok, detail: ok ? '' : `roles: ${list.map((u) => `${u.email}:${u.role}`).join(', ') || '(empty)'}` };
    });

    test('users: response tidak membocorkan passwordHash', async () => {
      const token = need(ctx.super?.token, 'super admin token');
      const res = await api('GET', '/api/users', { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const leaky = (res.json?.data || []).filter((u) => 'passwordHash' in u);
      return { ok: leaky.length === 0, detail: leaky.length ? `${leaky.length} user bocor` : '' };
    });

    // ── RBAC ──────────────────────────────────────────────────────────
    const forbidden = (name, who, method, pathFn, body) => {
      test(name, async () => {
        const token = need(ctx.tokens?.[who], `${who} token (login gagal)`);
        const p = typeof pathFn === 'function' ? pathFn() : pathFn;
        return expectStatus(await api(method, p, { token, body }), 403, 'forbidden');
      });
    };

    forbidden('rbac: STAFF POST /api/restaurants → 403', 'staffA', 'POST', '/api/restaurants', { name: 'Nope Resto', jastipFee: 1000 });
    forbidden('rbac: STAFF PATCH /api/restaurants/:id → 403', 'staffA', 'PATCH', '/api/restaurants/whatever', { name: 'Nope Resto' });
    forbidden('rbac: STAFF DELETE /api/restaurants/:id → 403', 'staffA', 'DELETE', '/api/restaurants/whatever');
    forbidden('rbac: STAFF POST /api/menu → 403', 'staffA', 'POST', '/api/menu', {
      restaurantId: 'ck0000000000000000000000',
      name: 'Nope',
      price: 1000,
      category: 'X',
    });
    forbidden('rbac: STAFF PATCH /api/menu/:id → 403', 'staffA', 'PATCH', '/api/menu/whatever', { name: 'Nope' });
    forbidden('rbac: STAFF DELETE /api/menu/:id → 403', 'staffA', 'DELETE', '/api/menu/whatever');
    forbidden('rbac: STAFF DELETE /api/orders/:id → 403', 'staffA', 'DELETE', '/api/orders/whatever');
    forbidden('rbac: STAFF PATCH /api/orders/:id/status → 403', 'staffA', 'PATCH', '/api/orders/whatever/status', { status: 'DELIVERED' });
    forbidden('rbac: STAFF PATCH /api/customers/:id → 403', 'staffA', 'PATCH', '/api/customers/whatever', { name: 'Nope' });
    forbidden('rbac: STAFF DELETE /api/customers/:id → 403', 'staffA', 'DELETE', '/api/customers/whatever');
    forbidden('rbac: STAFF GET /api/users → 403', 'staffA', 'GET', '/api/users');
    forbidden('rbac: STAFF POST /api/users → 403', 'staffA', 'POST', '/api/users', {
      email: 'nope@harness.test',
      password: USER_PASSWORD,
      name: 'Nope',
      role: 'STAFF',
    });
    forbidden('rbac: STAFF GET /api/settings → 403', 'staffA', 'GET', '/api/settings');
    forbidden('rbac: STAFF PATCH /api/settings → 403', 'staffA', 'PATCH', '/api/settings', { tagline: 'nope' });
    forbidden('rbac: STAFF GET /api/jastip-rules/tenant → 403', 'staffA', 'GET', '/api/jastip-rules/tenant');
    forbidden('rbac: STAFF PATCH /api/jastip-rules/tenant → 403', 'staffA', 'PATCH', '/api/jastip-rules/tenant', { fee: 1 });
    forbidden('rbac: ADMIN_TENANT GET /api/tenants → 403', 'adminA', 'GET', '/api/tenants');
    forbidden('rbac: ADMIN_TENANT POST /api/tenants → 403', 'adminA', 'POST', '/api/tenants', { name: 'Nope', slug: 'nope-slug' });
    forbidden('rbac: ADMIN_TENANT PATCH /api/tenants/:id → 403', 'adminA', 'PATCH', () => `/api/tenants/${need(ctx.tenantA, 'tenant A')}`, { name: 'Nope' });
    forbidden('rbac: ADMIN_TENANT PATCH /api/jastip-rules/global → 403', 'adminA', 'PATCH', '/api/jastip-rules/global', { fee: 1 });

    test('isolation: admin A tidak bisa GET user tenant B (404)', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const id = need(ctx.users?.adminB?.id, 'user admin B');
      return expectStatus(await api('GET', `/api/users/${id}`, { token }), 404);
    });

    test('isolation: admin A tidak bisa PATCH user tenant B (404)', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const id = need(ctx.users?.adminB?.id, 'user admin B');
      return expectStatus(await api('PATCH', `/api/users/${id}`, { token, body: { name: 'Hacked User' } }), 404);
    });

    test('users: admin A tidak bisa membuat SUPER_ADMIN (400)', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const res = await api('POST', '/api/users', {
        token,
        body: { email: 'evil@harness.test', password: USER_PASSWORD, name: 'Evil', role: 'SUPER_ADMIN' },
      });
      return expectStatus(res, 400);
    });

    test('users: admin A membuat user selalu di tenant sendiri', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const tA = need(ctx.tenantA, 'tenant A');
      const tB = need(ctx.tenantB, 'tenant B');
      const res = await api('POST', '/api/users', {
        token,
        body: { email: 'staff-a2@harness.test', password: USER_PASSWORD, name: 'Staff A2', role: 'STAFF', tenantId: tB },
      });
      const st = expectStatus(res, 201);
      if (!st.ok) return st;
      const createdTenant = res.json?.data?.tenantId;
      return { ok: createdTenant === tA, detail: createdTenant === tA ? '' : `created in ${createdTenant}` };
    });

    // ── core CRUD & tenant isolation ──────────────────────────────────
    test('restaurants: admin A membuat restoran di tenant A (201)', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const res = await api('POST', '/api/restaurants', { token, body: { name: 'Harness Resto A', jastipFee: 10000 } });
      const st = expectStatus(res, 201);
      if (!st.ok) return st;
      ctx.restA = res.json?.data?.id;
      return { ok: Boolean(ctx.restA), detail: ctx.restA ? '' : 'response missing id' };
    });

    test('menu: admin A membuat menu item di restoran A (201)', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const restA = need(ctx.restA, 'restoran A (create gagal)');
      const res = await api('POST', '/api/menu', {
        token,
        body: { restaurantId: restA, name: 'Nasi Harness', price: 20000, category: 'Makanan' },
      });
      const st = expectStatus(res, 201);
      if (!st.ok) return st;
      ctx.menuA = res.json?.data?.id;
      return { ok: Boolean(ctx.menuA), detail: ctx.menuA ? '' : 'response missing id' };
    });

    test('menu: list memuat menu item yang dibuat', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const restA = need(ctx.restA, 'restoran A (create gagal)');
      const res = await api('GET', `/api/menu?restaurantId=${restA}&isAvailable=true`, { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const items = res.json?.data || [];
      const found = items.some((i) => i.id === ctx.menuA);
      return { ok: found, detail: found ? '' : `got ${items.length} item` };
    });

    test('isolation: admin B tidak bisa GET restoran tenant A (404)', async () => {
      const token = need(ctx.tokens?.adminB, 'adminB token');
      const restA = need(ctx.restA, 'restoran A (create gagal)');
      return expectStatus(await api('GET', `/api/restaurants/${restA}`, { token }), 404);
    });

    test('isolation: admin B tidak bisa PATCH restoran tenant A (404)', async () => {
      const token = need(ctx.tokens?.adminB, 'adminB token');
      const restA = need(ctx.restA, 'restoran A (create gagal)');
      return expectStatus(await api('PATCH', `/api/restaurants/${restA}`, { token, body: { name: 'Nope' } }), 404);
    });

    test('customers: STAFF membuat customer di tenant sendiri (201)', async () => {
      const token = need(ctx.tokens?.staffA, 'staffA token');
      const res = await api('POST', '/api/customers', { token, body: { name: 'Harness Customer', phone: '081200000000' } });
      const st = expectStatus(res, 201);
      if (!st.ok) return st;
      ctx.customerA = res.json?.data?.id;
      return { ok: Boolean(ctx.customerA), detail: ctx.customerA ? '' : 'response missing id' };
    });

    test('rbac: STAFF boleh GET menu/restaurants/orders (200)', async () => {
      const token = need(ctx.tokens?.staffA, 'staffA token');
      for (const p of ['/api/menu', '/api/restaurants', '/api/orders']) {
        const st = expectStatus(await api('GET', p, { token }), 200, p);
        if (!st.ok) return st;
      }
      return { ok: true };
    });

    test('orders: preview menghitung jastip dari rule global (15000)', async () => {
      const token = need(ctx.tokens?.staffA, 'staffA token');
      const menuA = need(ctx.menuA, 'menu A (create gagal)');
      const items = [{ menuItemId: menuA, name: 'Nasi Harness', price: 20000, category: 'Makanan', includeJastip: true, quantity: 1 }];
      const res = await api('POST', '/api/orders/preview', { token, body: { items, ongkir: 5000 } });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const d = res.json?.data || {};
      const ok = d.subtotal === 20000 && d.jastipFeeTotal === 15000 && d.grandTotal === 40000;
      return { ok, detail: ok ? '' : `subtotal=${d.subtotal}, jastip=${d.jastipFeeTotal}, grand=${d.grandTotal}` };
    });

    test('orders: STAFF membuat order dengan total benar (201)', async () => {
      const token = need(ctx.tokens?.staffA, 'staffA token');
      const menuA = need(ctx.menuA, 'menu A (create gagal)');
      const items = [{ menuItemId: menuA, name: 'Nasi Harness', price: 20000, category: 'Makanan', includeJastip: true, quantity: 1 }];
      const body = { customerName: 'Harness Customer', customerId: ctx.customerA ?? null, items, ongkir: 5000 };
      const res = await api('POST', '/api/orders', { token, body, timeout: 8000 });
      const st = expectStatus(res, 201);
      if (!st.ok) return st;
      const d = res.json?.data || {};
      ctx.orderA = d.id;
      const ok = d.grandTotal === 40000 && d.items?.length === 1;
      return { ok, detail: ok ? '' : `grandTotal=${d.grandTotal}, items=${d.items?.length}` };
    });

    test('orders: STAFF update status order (200)', async () => {
      const token = need(ctx.tokens?.staffA, 'staffA token');
      const id = need(ctx.orderA, 'order A (create gagal)');
      const res = await api('PATCH', `/api/orders/${id}/status`, { token, body: { status: 'DELIVERED' } });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const status = res.json?.data?.status;
      return { ok: status === 'DELIVERED', detail: status === 'DELIVERED' ? '' : `status=${status}` };
    });

    test('isolation: admin B tidak bisa GET order tenant A (404)', async () => {
      const token = need(ctx.tokens?.adminB, 'adminB token');
      const id = need(ctx.orderA, 'order A (create gagal)');
      return expectStatus(await api('GET', `/api/orders/${id}`, { token }), 404);
    });

    test('settings: admin A GET settings sendiri (200)', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const res = await api('GET', '/api/settings', { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const ok = res.json?.data?.shopName === 'Harness A' && res.json?.data?.tenantId === ctx.tenantA;
      return { ok, detail: ok ? '' : snippet(res) };
    });

    test('settings: admin A PATCH settings & tersimpan', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const upd = await api('PATCH', '/api/settings', { token, body: { tagline: 'Harness Tagline' } });
      const st = expectStatus(upd, 200);
      if (!st.ok) return st;
      const get = await api('GET', '/api/settings', { token });
      const st2 = expectStatus(get, 200);
      if (!st2.ok) return st2;
      return { ok: get.json?.data?.tagline === 'Harness Tagline', detail: get.json?.data?.tagline === 'Harness Tagline' ? '' : snippet(get) };
    });

    test('rules: admin B PATCH rule tenant sendiri (200)', async () => {
      const token = need(ctx.tokens?.adminB, 'adminB token');
      const res = await api('PATCH', '/api/jastip-rules/tenant', {
        token,
        body: { type: 'PER_UNIT', fee: 5000, multiple: 2, useGlobalRule: false },
      });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      return { ok: res.json?.data?.fee === 5000, detail: res.json?.data?.fee === 5000 ? '' : snippet(res) };
    });

    test('rules: GET rule tenant B mengembalikan nilai baru', async () => {
      const token = need(ctx.tokens?.adminB, 'adminB token');
      const res = await api('GET', '/api/jastip-rules/tenant', { token });
      const st = expectStatus(res, 200);
      if (!st.ok) return st;
      const ok = res.json?.data?.fee === 5000 && res.json?.data?.useGlobalRule === false;
      return { ok, detail: ok ? '' : snippet(res) };
    });

    test('analytics: admin A GET /api/analytics/sales (200)', async () => {
      const token = need(ctx.tokens?.adminA, 'adminA token');
      const res = await api('GET', '/api/analytics/sales', { token });
      return expectStatus(res, 200);
    });

    test('analytics: STAFF boleh baca analytics (200)', async () => {
      const token = need(ctx.tokens?.staffA, 'staffA token');
      const res = await api('GET', '/api/analytics/sales', { token });
      return expectStatus(res, 200);
    });

    test('tenants: super admin GET stats tenant A (200)', async () => {
      const token = need(ctx.super?.token, 'super admin token');
      const tA = need(ctx.tenantA, 'tenant A');
      const res = await api('GET', `/api/tenants/${tA}/stats`, { token });
      return expectStatus(res, 200);
    });

    // 3. Execute tests, restarting the backend after crashes.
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
        await delay(200);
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
