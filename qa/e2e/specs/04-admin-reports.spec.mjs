import { test, expect } from 'playwright/test';
import { hasAdmin, url } from '../lib/env.mjs';
import { attachScreenshot, loginAdmin } from '../lib/helpers.mjs';

test.describe('Admin Jastiper: laporan, route utama, QRIS', () => {
  test('halaman utama Admin dapat dibuka dan navigasi Laporan tersedia', async ({
    page,
  }, testInfo) => {
    test.skip(!hasAdmin(), 'Isi QA_ADMIN_EMAIL dan QA_ADMIN_PASSWORD');
    await loginAdmin(page);

    const routes = [
      '/admin/dashboard',
      '/admin/orders',
      '/admin/menus',
      '/admin/rejastipers',
      '/admin/qris',
      '/admin/reports',
      '/admin/settings',
    ];
    for (const path of routes) {
      const response = await page.goto(url(envBackoffice(), path), {
        waitUntil: 'domcontentloaded',
      });
      expect(response, `Route ${path} tidak merespons`).toBeTruthy();
      expect(response.status(), `Route ${path} status`).toBeLessThan(400);
      await expect(page.locator('body')).toBeVisible();
      const body = await page.locator('body').innerText();
      expect(/404|not found/i.test(body) && !/laporan|order|menu/i.test(body), `Route ${path} tampak 404`).toBe(false);
    }

    await page.goto(url(envBackoffice(), '/admin/dashboard'), {
      waitUntil: 'domcontentloaded',
    });
    const reportNav = page
      .getByRole('link', { name: /^laporan$/i })
      .or(page.getByRole('button', { name: /^laporan$/i }));
    await expect(reportNav.first(), 'Menu Laporan tidak ada di navigasi Admin').toBeVisible();
    await attachScreenshot(page, testInfo, 'admin-dashboard-with-reports-nav');
  });

  test('D-01/D-09: /admin/reports menampilkan ringkasan dan tidak membuka scope lanjutan', async ({
    page,
  }, testInfo) => {
    test.skip(!hasAdmin(), 'Isi QA_ADMIN_EMAIL dan QA_ADMIN_PASSWORD');
    await loginAdmin(page);
    const response = await page.goto(url(envBackoffice(), '/admin/reports'), {
      waitUntil: 'domcontentloaded',
    });
    expect(response.status(), 'Halaman laporan status').toBeLessThan(400);
    await expect(page.getByRole('heading', { name: /laporan/i }).first()).toBeVisible();

    const from = page.getByLabel(/dari tanggal|dari/i).first();
    const to = page.getByLabel(/sampai tanggal|sampai/i).first();
    await expect(from, 'Filter dari tanggal tidak ada').toBeVisible();
    await expect(to, 'Filter sampai tanggal tidak ada').toBeVisible();

    // Rentang terbalik harus ditolak/divalidasi, bukan crash.
    await from.fill('2026-12-31');
    await to.fill('2026-12-01');
    const apply = page.getByRole('button', { name: /terapkan|filter|tampilkan/i }).first();
    await apply.click();
    await expect(
      page.getByRole('alert').filter({ hasText: /tidak boleh setelah/i }),
      'Rentang tanggal terbalik tidak menampilkan validasi',
    ).toBeVisible();

    // Rentang valid: data ringkasan/laporan tampil atau empty state jelas.
    await from.fill('2026-12-01');
    await to.fill('2026-12-30');
    await apply.click();
    await expect(
      page
        .getByText(/order selesai|performa re-jastiper|total order|ringkasan order/i)
        .first(),
      'Konten ringkasan laporan tidak tampil',
    ).toBeVisible();

    await expect(page.getByText(/Periode 2026-12-01 s.d. 2026-12-30/)).toBeVisible();
    const body = await page.locator('body').innerText();
    expect(body).not.toMatch(/menu terlaris/i);
    expect(body).not.toMatch(/ekspor csv|export csv|unduh csv/i);
    expect(
      await page.getByRole('button', { name: /ekspor|export/i }).count(),
      'Tombol ekspor bukan scope MVP D-09',
    ).toBe(0);
    await expect(page.getByRole('table')).toBeVisible();
    await attachScreenshot(page, testInfo, 'admin-reports');
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('table')).toBeHidden();
    await expect(page.getByRole('heading', { name: /Admin Jastiper \(SELF\)/i })).toBeVisible();
    await expect(page.getByText('Terakhir aktif').first()).toBeVisible();
    await attachScreenshot(page, testInfo, 'admin-reports-mobile');
  });

  test('QRIS page tidak menawarkan generate QRIS otomatis', async ({ page }, testInfo) => {
    test.skip(!hasAdmin(), 'Isi QA_ADMIN_EMAIL dan QA_ADMIN_PASSWORD');
    await loginAdmin(page);
    await page.goto(url(envBackoffice(), '/admin/qris'), {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByRole('heading', { name: /qris/i }).first()).toBeVisible();
    await expect(
      await page.getByRole('button', { name: /generate qris|buat qris otomatis/i }).count(),
      'Generate QRIS otomatis bukan fitur MVP',
    ).toBe(0);
    await expect(page.getByText(/qris/i).first()).toBeVisible();
    await attachScreenshot(page, testInfo, 'admin-qris');
  });
});

function envBackoffice() {
  return process.env.QA_BACKOFFICE_URL
    ? process.env.QA_BACKOFFICE_URL.replace(/\/+$/, '')
    : 'http://localhost:3001';
}
