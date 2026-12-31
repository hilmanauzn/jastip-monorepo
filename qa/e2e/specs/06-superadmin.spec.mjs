import { test, expect } from 'playwright/test';
import { env, hasSuperAdmin, url } from '../lib/env.mjs';
import {
  attachScreenshot,
  expectBlockedOrLogin,
  loginSuperAdmin,
} from '../lib/helpers.mjs';

test.describe('Super Admin: platform read-only dan guard', () => {
  test('Domains read-only dan monitoring tanpa aksi tulis', async ({ page }, testInfo) => {
    test.skip(!hasSuperAdmin(), 'Isi QA_SUPERADMIN_EMAIL dan QA_SUPERADMIN_PASSWORD');
    await loginSuperAdmin(page);
    await expect(page).toHaveURL(/\/super-admin\/dashboard(?:\?|$)/);

    const domains = await page.goto(url(env.backofficeUrl, '/super-admin/domains'), {
      waitUntil: 'domcontentloaded',
    });
    expect(domains.status()).toBeLessThan(400);
    await expect(page.getByText(/custom domain.*belum tersedia/i), 'Label custom domain belum tersedia hilang').toBeVisible();
    await expect(
      await page.getByRole('button', { name: /tambah custom domain|verifikasi dns/i }).count(),
      'Aksi custom domain tidak boleh ada di MVP',
    ).toBe(0);
    await attachScreenshot(page, testInfo, 'super-admin-domains');

    const monitoring = await page.goto(url(env.backofficeUrl, '/super-admin/monitoring'), {
      waitUntil: 'domcontentloaded',
    });
    expect(monitoring.status()).toBeLessThan(400);
    await expect(page.getByText(/baca saja|read-only|read only/i).first()).toBeVisible();
    const forbidden = page.getByRole('button', {
      name: /verifikasi pembayaran|tandai selesai|tandai gagal|assign ke re-jastiper|kelola qris/i,
    });
    expect(await forbidden.count(), 'Aksi tulis tenant muncul di Super Admin').toBe(0);
    await attachScreenshot(page, testInfo, 'super-admin-monitoring');
  });

  test('Super Admin tidak bisa masuk area Admin atau Re-Jastiper', async ({ page }) => {
    test.skip(!hasSuperAdmin(), 'Isi QA_SUPERADMIN_EMAIL dan QA_SUPERADMIN_PASSWORD');
    await loginSuperAdmin(page);
    await page.goto(url(env.backofficeUrl, '/admin/dashboard'), {
      waitUntil: 'domcontentloaded',
    });
    await expectBlockedOrLogin(page, 'Super Admin ke admin');
    await page.goto(url(env.backofficeUrl, '/rejastiper/dashboard'), {
      waitUntil: 'domcontentloaded',
    });
    await expectBlockedOrLogin(page, 'Super Admin ke rejastiper');
  });
});
