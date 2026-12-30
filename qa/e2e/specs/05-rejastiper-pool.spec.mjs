import { test, expect } from 'playwright/test';
import { hasRejastiper, url } from '../lib/env.mjs';
import {
  attachScreenshot,
  expectBlockedOrLogin,
  loginRejastiper,
  tinyPng,
} from '../lib/helpers.mjs';

function backofficeUrl(path) {
  const base = (process.env.QA_BACKOFFICE_URL || 'http://localhost:3001').replace(/\/+$/, '');
  return `${base}${path}`;
}

test.describe('Re-Jastiper: pool, klaim, dan batas role', () => {
  test('Pool tidak membocorkan PII customer dan tanpa aksi Admin', async ({
    page,
  }, testInfo) => {
    test.skip(!hasRejastiper(), 'Isi QA_REJASTIPER_EMAIL dan QA_REJASTIPER_PASSWORD');
    await loginRejastiper(page);
    await expect(page).toHaveURL(/\/rejastiper\/dashboard(?:\?|$)/);
    const poolResponse = page.waitForResponse(r => new URL(r.url()).pathname === '/api/rejastiper/pool' && r.request().method() === 'GET');
    const response = await page.goto(backofficeUrl('/rejastiper/pool'), {
      waitUntil: 'domcontentloaded',
    });
    expect(response.status(), 'Halaman pool status').toBeLessThan(400);
    await expect(page.getByRole('heading', { name: /pool/i }).first()).toBeVisible();

    const main = page.locator('main').first();
    const text = await (await main.count() ? main.innerText() : page.locator('body').innerText());
    expect(
      text,
      'Pool membocorkan nomor HP customer sebelum klaim',
    ).not.toMatch(/(?:\+62|08)\d{8,}/);
    const pool = await poolResponse;
    expect(pool.status()).toBe(200);
    const { data } = await pool.json();
    expect(JSON.stringify(data)).not.toMatch(/"(?:customer(?:Name|Phone|Address|Id)?|phone|address)"\s*:/i);
    if (process.env.QA_CLAIM_POOL === '1') {
      const number = process.env.QA_POOL_ORDER;
      expect(data.some(order => order.orderNumber === number && order.status === 'READY_TO_PROCESS')).toBe(true);
      const card = page.locator('article').filter({ hasText: number });
      await expect(card).toBeVisible();
      await expect(card).not.toContainText(/QA Pool|(?:nama|alamat) customer\s*:/i);
      expect(await page.locator('main').innerText()).not.toMatch(/(?:\+62|08)\d{8,}/);
    }

    const adminActions = page.getByRole('button', {
      name: /verifikasi pembayaran|tandai selesai|tandai gagal|assign ke re-jastiper/i,
    });
    expect(await adminActions.count(), 'Aksi Admin muncul di UI Re-Jastiper').toBe(0);
    await attachScreenshot(page, testInfo, 'rejastiper-pool');
  });

  test('Re-Jastiper tidak bisa membuka area Admin atau Super Admin', async ({
    browser,
  }) => {
    test.skip(!hasRejastiper(), 'Isi QA_REJASTIPER_EMAIL dan QA_REJASTIPER_PASSWORD');
    const context = await browser.newContext();
    const page = await context.newPage();
    await loginRejastiper(page);
    await page.goto(backofficeUrl('/admin/dashboard'), { waitUntil: 'domcontentloaded' });
    await expectBlockedOrLogin(page, 'Re-Jastiper ke admin');
    await page.goto(backofficeUrl('/super-admin/dashboard'), {
      waitUntil: 'domcontentloaded',
    });
    await expectBlockedOrLogin(page, 'Re-Jastiper ke super-admin');
    await context.close();
  });

  test('Klaim pool, mulai proses, dan unggah bukti pembelian (opt-in QA_CLAIM_POOL=1)', async ({
    page,
  }, testInfo) => {
    test.skip(!hasRejastiper(), 'Isi QA_REJASTIPER_EMAIL dan QA_REJASTIPER_PASSWORD');
    test.skip(
      process.env.QA_CLAIM_POOL !== '1',
      'Aktifkan QA_CLAIM_POOL=1 untuk menguji klaim pool yang mengubah data',
    );
    await loginRejastiper(page);
    await page.goto(backofficeUrl('/rejastiper/pool'), { waitUntil: 'domcontentloaded' });

    const number = process.env.QA_POOL_ORDER;
    expect(number, 'Isi QA_POOL_ORDER dengan nomor order uji siap proses').toMatch(/^ORD-\d{8}-[A-F0-9]{6}$/);
    const card = page.locator('article').filter({ hasText: number });
    await expect(card).toBeVisible();
    await expect(card).not.toContainText(/(?:\+62|08)\d{8,}/);
    await attachScreenshot(page, testInfo, 'pool-before-claim');
    await card.getByRole('button', { name: /klaim order/i }).click();
    await expect(page).toHaveURL(/\/rejastiper\/orders\//);
    await expect(page.getByRole('heading', { name: new RegExp(number) })).toBeVisible();
    await expect(page.getByText(/Customer: .+ · /)).toBeVisible();
    await attachScreenshot(page, testInfo, 'rejastiper-claimed');
    await page.getByRole('button', { name: /mulai proses/i }).click();
    await expect(page.getByText('Diproses', { exact: true }).first()).toBeVisible();
    await page.locator('input[type="file"]').setInputFiles({
      name: 'bukti-pembelian.png',
      mimeType: 'image/png',
      buffer: tinyPng(),
    });
    await page.getByRole('button', { name: /unggah bukti pembelian/i }).click();
    await expect(page.getByText('Bukti Pembelian Diunggah', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('bukti-pembelian.png')).toBeVisible();
    await attachScreenshot(page, testInfo, 'rejastiper-proof-uploaded');
  });
});
