import { test, expect } from 'playwright/test';
import { env, url } from '../lib/env.mjs';
import {
  assertNoHorizontalOverflow,
  attachScreenshot,
  expectBlockedOrLogin,
} from '../lib/helpers.mjs';

test.describe('Smoke aplikasi konsep baru', () => {
  test('storefront terbuka, mobile-first, tanpa marketplace', async ({ page }, testInfo) => {
    const response = await page.goto(url(env.storefrontUrl, '/'), {
      waitUntil: 'domcontentloaded',
    });
    expect(response, 'Storefront tidak merespons').toBeTruthy();
    expect(response.status(), 'Status storefront').toBeLessThan(400);
    await expect(page.locator('body')).toBeVisible();

    const text = await page.locator('body').innerText();
    expect(text.trim().length, 'Storefront tampak kosong').toBeGreaterThan(20);
    expect(text).not.toMatch(/pilih jastiper|daftar jastiper|marketplace/i);

    await assertNoHorizontalOverflow(page, 'storefront desktop');
    await attachScreenshot(page, testInfo, 'storefront-1280');

    await page.setViewportSize({ width: 390, height: 844 });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await assertNoHorizontalOverflow(page, 'storefront mobile');
    await attachScreenshot(page, testInfo, 'storefront-390');
  });

  test('backoffice login tampil dan route terproteksi menolak anonim', async ({
    page,
  }, testInfo) => {
    const response = await page.goto(url(env.backofficeUrl, '/login'), {
      waitUntil: 'domcontentloaded',
    });
    expect(response, 'Backoffice tidak merespons').toBeTruthy();
    expect(response.status(), 'Status halaman login').toBeLessThan(400);

    const email = page
      .getByLabel(/email/i)
      .or(page.locator('input[type="email"]'))
      .first();
    const password = page
      .getByLabel(/password|kata sandi/i)
      .or(page.locator('input[type="password"]'))
      .first();
    await expect(email).toBeVisible();
    await expect(password).toBeVisible();
    await attachScreenshot(page, testInfo, 'backoffice-login');

    await page.goto(url(env.backofficeUrl, '/admin/dashboard'), {
      waitUntil: 'domcontentloaded',
    });
    await expectBlockedOrLogin(page, 'admin dashboard tanpa login');
  });
});
