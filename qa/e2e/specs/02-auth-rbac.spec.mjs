import { test, expect } from 'playwright/test';
import { env, hasAdmin, hasRejastiper, hasSuperAdmin, url } from '../lib/env.mjs';
import {
  attachScreenshot,
  expectBlockedOrLogin,
  fillField,
  gotoReady,
  loginAdmin,
  loginRejastiper,
  loginStaff,
  loginSuperAdmin,
  selectTenantIfNeeded,
} from '../lib/helpers.mjs';

test.describe('Auth staff dan batas role', () => {
  test('Admin Jastiper login dan masuk dashboard tenant', async ({ page }, testInfo) => {
    test.skip(!hasAdmin(), 'Isi QA_ADMIN_EMAIL dan QA_ADMIN_PASSWORD');
    const nativeSubmits = [];
    page.on('request', req => {
      if (req.isNavigationRequest() && req.url().includes('/login?')) nativeSubmits.push(req.method());
    });
    await loginAdmin(page);
    expect(nativeSubmits).toEqual([]);
    await expect(page).toHaveURL(/\/admin\/dashboard(?:\?|$)/);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    await attachScreenshot(page, testInfo, 'admin-dashboard');
  });

  test('Login dengan password salah ditolak generik', async ({ page }) => {
    test.skip(!env.adminEmail, 'Isi QA_ADMIN_EMAIL');
    await gotoReady(page, url(env.backofficeUrl, '/login'));
    await fillField(page, /email/i, env.adminEmail);
    await fillField(page, /password|kata sandi/i, `salah-${Date.now()}`);
    await page.getByRole('button', { name: /masuk|login/i }).click();
    await expect(page).toHaveURL(/\/login(?:\?|$)/);
    await expect(
      page.getByText(/salah|kredensial|tidak valid|gagal|periksa/i).first(),
    ).toBeVisible();
  });

  test('Re-Jastiper memilih tenant aktif dan bisa berpindah tenant', async ({
    page,
  }, testInfo) => {
    test.skip(!hasRejastiper(), 'Isi QA_REJASTIPER_EMAIL dan QA_REJASTIPER_PASSWORD');
    await loginRejastiper(page);
    await expect(page).toHaveURL(/\/rejastiper\/dashboard(?:\?|$)/);
    await attachScreenshot(page, testInfo, 'rejastiper-dashboard');

    if (env.secondTenantSlug || env.secondTenantName) {
      await page.goto(url(env.backofficeUrl, '/select-tenant'), {
        waitUntil: 'domcontentloaded',
      });
      await selectTenantIfNeeded(
        page,
        env.secondTenantName || env.secondTenantSlug,
      );
      await expect(page).toHaveURL(/\/(rejastiper|admin)\/dashboard(?:\?|$)/);
      await attachScreenshot(page, testInfo, 'rejastiper-switched-tenant');
    }
  });

  test('Guard role: Admin tidak masuk super-admin, Re-Jastiper tidak masuk admin', async ({
    browser,
  }) => {
    test.skip(!hasAdmin() || !hasRejastiper(), 'Butuh kredensial Admin dan Re-Jastiper');

    const adminContext = await browser.newContext();
    const adminPage = await adminContext.newPage();
    await loginAdmin(adminPage);
    await adminPage.goto(url(env.backofficeUrl, '/super-admin/dashboard'), {
      waitUntil: 'domcontentloaded',
    });
    await expectBlockedOrLogin(adminPage, 'Admin ke super-admin');
    await adminContext.close();

    const rjContext = await browser.newContext();
    const rjPage = await rjContext.newPage();
    await loginRejastiper(rjPage);
    await rjPage.goto(url(env.backofficeUrl, '/admin/dashboard'), {
      waitUntil: 'domcontentloaded',
    });
    await expectBlockedOrLogin(rjPage, 'Re-Jastiper ke admin');
    await rjContext.close();
  });

  test('Super Admin login dan masuk dashboard platform', async ({ page }, testInfo) => {
    test.skip(!hasSuperAdmin(), 'Isi QA_SUPERADMIN_EMAIL dan QA_SUPERADMIN_PASSWORD');
    await loginSuperAdmin(page);
    await expect(page).toHaveURL(/\/super-admin\/dashboard(?:\?|$)/);
    await attachScreenshot(page, testInfo, 'super-admin-dashboard');
  });

  test('Re-Jastiper multi-tenant melihat daftar membership saat login', async ({
    browser,
  }, testInfo) => {
    test.skip(
      !hasRejastiper() || !(env.secondTenantSlug || env.secondTenantName),
      'Butuh Re-Jastiper multi-tenant dan QA_SECOND_TENANT_SLUG',
    );
    const context = await browser.newContext();
    const page = await context.newPage();
    await loginStaff(page, env.rejastiperEmail, env.rejastiperPassword);
    if (/\/select-tenant/.test(page.url())) {
      await expect(page.getByText(new RegExp(env.tenantSlug || env.tenantName, 'i')).first()).toBeVisible();
      await attachScreenshot(page, testInfo, 'select-tenant-list');
      await selectTenantIfNeeded(page, env.tenantName || env.tenantSlug);
    } else {
      // Bila seed langsung memilih satu tenant, buka pemilih secara eksplisit.
      await page.goto(url(env.backofficeUrl, '/select-tenant'), {
        waitUntil: 'domcontentloaded',
      });
      await expect(page.getByText(new RegExp(env.tenantSlug || env.tenantName, 'i')).first()).toBeVisible();
    }
    await context.close();
  });
});
