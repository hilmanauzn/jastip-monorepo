import { expect } from 'playwright/test';
import { env, url } from './env.mjs';

const TINY_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';

export function tinyPng() {
  return Buffer.from(TINY_PNG, 'base64');
}

export function uniqueMarker(prefix = 'QA') {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

export function uniquePhone() {
  return `0812${String(Date.now()).slice(-8)}`;
}

export async function attachScreenshot(page, testInfo, name) {
  const body = await page.screenshot({ fullPage: true });
  await testInfo.attach(name, { body, contentType: 'image/png' });
}

export async function gotoReady(page, target) {
  const response = await page.goto(target, { waitUntil: 'domcontentloaded' });
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {});
  return response;
}

export async function assertNoHorizontalOverflow(page, label) {
  const result = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    result.scrollWidth <= result.innerWidth + 1,
    `${label}: overflow horizontal ${result.scrollWidth}px > ${result.innerWidth}px`,
  ).toBe(true);
}

export async function fillField(page, labelRegex, value) {
  const byLabel = page.getByLabel(labelRegex);
  if (await byLabel.count()) {
    await byLabel.first().fill(value);
    return;
  }
  const byPlaceholder = page.getByPlaceholder(labelRegex);
  if (await byPlaceholder.count()) {
    await byPlaceholder.first().fill(value);
    return;
  }
  const type = /password|kata sandi/i.test(String(labelRegex))
    ? 'password'
    : /email/i.test(String(labelRegex))
      ? 'email'
      : /hp|whatsapp|telepon|telp/i.test(String(labelRegex))
        ? 'tel'
        : null;
  if (type) {
    const input = page.locator(`input[type="${type}"]`).first();
    if (await input.count()) {
      await input.fill(value);
      return;
    }
  }
  throw new Error(`Field dengan label ${labelRegex} tidak ditemukan di ${page.url()}`);
}

export async function loginStaff(page, email, password) {
  await page.goto(url(env.backofficeUrl, '/login'), { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: /masuk|login/i })).toBeEnabled();
  await fillField(page, /email/i, email);
  await fillField(page, /password|kata sandi/i, password);
  const [response] = await Promise.all([
    page.waitForResponse(r => new URL(r.url()).pathname === '/api/auth/login' && r.request().method() === 'POST'),
    page.getByRole('button', { name: /masuk|login/i }).click(),
  ]);
  expect(response.status(), 'POST login staff').toBe(200);
  await expect(page).not.toHaveURL(/\/login(?:\?|$)/, { timeout: 20_000 });
}

export async function selectTenantIfNeeded(page, tenant) {
  if (!tenant) return;
  const onSelect = /\/select-tenant/.test(page.url());
  const hasSelector = (await page.getByText(/pilih tenant/i).count()) > 0;
  if (!onSelect && !hasSelector) return;

  const regex = new RegExp(tenant.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const card = page.locator('article').filter({ hasText: regex }).first();
  await expect(card, `Kartu tenant ${tenant} tidak ditemukan`).toBeVisible({
    timeout: 20_000,
  });
  await card.getByRole('button', { name: /pilih tenant/i }).click();
  await expect(page).not.toHaveURL(/\/select-tenant/, { timeout: 20_000 });
}

export async function loginAdmin(page) {
  await loginStaff(page, env.adminEmail, env.adminPassword);
  await selectTenantIfNeeded(page, env.tenantName || env.tenantSlug);
}

export async function loginRejastiper(page) {
  await loginStaff(page, env.rejastiperEmail, env.rejastiperPassword);
  await selectTenantIfNeeded(page, env.tenantName || env.tenantSlug);
}

export async function loginSuperAdmin(page) {
  await loginStaff(page, env.superEmail, env.superPassword);
}

export async function expectBlockedOrLogin(page, label) {
  await expect
    .poll(
      async () => {
        if (/\/login/.test(page.url())) return true;
        const text = await page.locator('body').innerText().catch(() => '');
        return /403|forbidden|tidak punya akses|akses ditolak|tidak diizinkan|akses khusus|halaman tidak tersedia|tidak ditemukan/i.test(
          text,
        );
      },
      { timeout: 12_000, message: `${label}: harus redirect login atau tampil 403/terblokir` },
    )
    .toBe(true);
}

export async function findThemeToggle(page) {
  const byAria = page.locator(
    'button[aria-label*="tema" i], button[aria-label*="theme" i], button[aria-label*="mode" i], button[title*="tema" i], button[title*="theme" i]',
  );
  if (await byAria.count()) return byAria.first();
  const byText = page
    .getByRole('button', { name: /gelap|terang|dark|light|tema|theme/i })
    .first();
  if (await byText.count()) return byText;
  return null;
}

export async function readThemeState(page) {
  return page.evaluate(() => {
    const html = document.documentElement;
    const style = getComputedStyle(html);
    return {
      theme: html.getAttribute('data-theme'),
      colorScheme: style.colorScheme,
      stored: Object.fromEntries(
        Object.entries(localStorage).filter(([key]) => /theme|tema/i.test(key)),
      ),
    };
  });
}

function parseRgb(value) {
  const match = /rgba?\(([^)]+)\)/i.exec(value);
  if (!match) return null;
  const parts = match[1].split(',').map((part) => Number.parseFloat(part.trim()));
  if (parts.length < 3 || parts.some((n) => Number.isNaN(n))) return null;
  return { r: parts[0], g: parts[1], b: parts[2], a: parts[3] ?? 1 };
}

function channel(value) {
  const v = value / 255;
  return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}

function luminance({ r, g, b }) {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export async function tokenContrast(page, selector, fgVar, bgVar) {
  const values = await page.evaluate(
    ({ selector, fgVar, bgVar }) => {
      const host = document.querySelector(selector) || document.body;
      if (!host) return null;
      const probe = document.createElement('span');
      probe.style.position = 'absolute';
      probe.style.visibility = 'hidden';
      probe.style.color = `var(${fgVar})`;
      probe.style.backgroundColor = `var(${bgVar})`;
      host.appendChild(probe);
      const computed = getComputedStyle(probe);
      const result = { color: computed.color, background: computed.backgroundColor };
      probe.remove();
      return result;
    },
    { selector, fgVar, bgVar },
  );
  if (!values) return null;
  const fg = parseRgb(values.color);
  const bg = parseRgb(values.background);
  if (!fg || !bg) return null;
  return contrastRatio(fg, bg);
}

export async function expectVisibleText(page, regex, label) {
  await expect(page.getByText(regex).first(), label).toBeVisible();
}

export async function captureReceiptPng(page, testInfo) {
  const link = page.getByRole('link', { name: /unduh receipt|download receipt/i }).first();
  const button = page.getByRole('button', { name: /unduh receipt|download receipt/i }).first();
  const el = (await link.count()) ? link : button;
  await expect(el, 'Tautan/tombol unduh receipt tidak ditemukan').toBeVisible();
  const href = await el.getAttribute('href');
  if (href) {
    const res = await page.request.get(new URL(href, page.url()).toString());
    expect(res.status(), 'Receipt harus dapat diunduh').toBe(200);
    expect(res.headers()['content-type'] || '').toMatch(/image\/png/i);
    const body = await res.body();
    expect(body.length, 'Isi receipt PNG tidak kosong').toBeGreaterThan(100);
    await testInfo.attach('receipt.png', { body, contentType: 'image/png' });
    return;
  }
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 20_000 }),
    el.click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.png$/i);
  const destination = testInfo.outputPath('receipt.png');
  await download.saveAs(destination);
  await testInfo.attach('receipt.png', { path: destination, contentType: 'image/png' });
}

export async function maybeConfirmDialog(page, confirmRegex = /verifikasi|ya|lanjut|konfirmasi/i) {
  const dialog = page.getByRole('dialog').first();
  if (await dialog.count()) {
    const confirm = dialog.getByRole('button', { name: confirmRegex }).first();
    if (await confirm.count()) await confirm.click();
  }
}
