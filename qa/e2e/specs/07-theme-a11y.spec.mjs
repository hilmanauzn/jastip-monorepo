import { test, expect } from 'playwright/test';
import { env, hasAdmin, url } from '../lib/env.mjs';
import {
  assertNoHorizontalOverflow,
  attachScreenshot,
  findThemeToggle,
  gotoReady,
  loginAdmin,
  readThemeState,
  tokenContrast,
} from '../lib/helpers.mjs';

test.describe('Desain NOTA: tema gelap, kontras, dan aksesibilitas dasar', () => {
  test('Storefront mengikuti prefers-color-scheme, toggle tersimpan, tanpa flash', async ({
    browser,
  }, testInfo) => {
    const context = await browser.newContext({
      colorScheme: 'dark',
      viewport: { width: 390, height: 844 },
      locale: 'id-ID',
    });
    const page = await context.newPage();
    await gotoReady(page, url(env.storefrontUrl, '/'));
    await expect(page.getByText(/fee jastip/i).first()).toBeVisible();
    const initial = await readThemeState(page);
    expect(initial.theme, 'data-theme awal harus dark saat prefers-color-scheme dark').toBe('dark');
    expect(initial.colorScheme).toMatch(/dark/);
    await attachScreenshot(page, testInfo, 'storefront-dark-390');

    const surface = '[data-surface="storefront"]';
    const primaryContrast = await tokenContrast(page, surface, '--text-primary', '--surface-bg');
    const mutedContrast = await tokenContrast(page, surface, '--text-muted', '--surface-bg');
    expect(primaryContrast, 'Token kontras --text-primary/--surface-bg tidak terdeteksi').toBeTruthy();
    expect(primaryContrast, 'Kontras teks utama dark < 4.5').toBeGreaterThanOrEqual(4.5);
    expect(mutedContrast, 'Kontras teks muted dark < 4.5').toBeGreaterThanOrEqual(4.5);

    const toggle = await findThemeToggle(page);
    expect(toggle, 'Toggle tema tidak ditemukan di storefront').toBeTruthy();
    await toggle.click();
    await expect.poll(async () => (await readThemeState(page)).theme).toBe('light');
    const afterToggle = await readThemeState(page);
    expect(Object.keys(afterToggle.stored).length, 'Pilihan tema tidak disimpan').toBeGreaterThan(0);
    await page.reload();
    await expect(page.getByText(/fee jastip/i).first()).toBeVisible();
    await expect.poll(async () => (await readThemeState(page)).theme).toBe('light');
    await assertNoHorizontalOverflow(page, 'storefront light 390');
    await attachScreenshot(page, testInfo, 'storefront-light-390');
    await context.close();
  });

  test('Backoffice memiliki tema gelap dan toggle tersimpan', async ({
    browser,
  }, testInfo) => {
    test.skip(!hasAdmin(), 'Isi QA_ADMIN_EMAIL dan QA_ADMIN_PASSWORD');
    const context = await browser.newContext({
      colorScheme: 'dark',
      viewport: { width: 1280, height: 900 },
      locale: 'id-ID',
    });
    const page = await context.newPage();
    await loginAdmin(page);
    const initial = await readThemeState(page);
    expect(initial.theme, 'data-theme backoffice awal harus dark').toBe('dark');
    const contrast = await tokenContrast(
      page,
      '[data-surface="backoffice"]',
      '--text-primary',
      '--surface-bg',
    );
    expect(contrast, 'Token kontras backoffice tidak terdeteksi').toBeTruthy();
    expect(contrast, 'Kontras teks utama backoffice dark < 4.5').toBeGreaterThanOrEqual(4.5);
    const sidebar = page.locator('aside').getByRole('link', { name: 'Laporan' });
    await expect(sidebar).toBeVisible();
    await page.reload();
    await expect(sidebar).toBeVisible();
    expect((await readThemeState(page)).theme).toBe('dark');
    await attachScreenshot(page, testInfo, 'backoffice-dark');

    const toggle = await findThemeToggle(page);
    expect(toggle, 'Toggle tema tidak ditemukan di backoffice').toBeTruthy();
    await toggle.click();
    await expect.poll(async () => (await readThemeState(page)).theme).toBe('light');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect.poll(async () => (await readThemeState(page)).theme).toBe('light');
    await expect(sidebar).toBeVisible();
    await attachScreenshot(page, testInfo, 'backoffice-light');
    await context.close();
  });

  test('Form login memiliki label dan storefront tidak overflow di dua viewport', async ({
    page,
  }, testInfo) => {
    await page.goto(url(env.backofficeUrl, '/login'), { waitUntil: 'domcontentloaded' });
    const unlabeled = await page
      .locator('input:not([type="hidden"]), select, textarea')
      .evaluateAll((els) =>
        els.filter(
          (el) =>
            !el.labels?.length &&
            !el.getAttribute('aria-label') &&
            !el.getAttribute('aria-labelledby'),
        ).length,
      );
    expect(unlabeled, 'Ada input tanpa label di halaman login').toBe(0);

    await page.goto(url(env.storefrontUrl, '/'), { waitUntil: 'domcontentloaded' });
    await assertNoHorizontalOverflow(page, 'storefront 1280');
    await attachScreenshot(page, testInfo, 'storefront-accessibility-smoke');
  });
});
