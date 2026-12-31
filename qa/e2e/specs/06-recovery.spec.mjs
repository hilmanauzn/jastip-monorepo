import { expect, test } from 'playwright/test';
import { env, url } from '../lib/env.mjs';
import { assertNoHorizontalOverflow, gotoReady, uniquePhone } from '../lib/helpers.mjs';

const cart = 'jastip_storefront_cart_v1';
const pending = () => Object.keys(sessionStorage).filter(key => key.startsWith('jastip_checkout_v1:')).length;

test('Guest: konfirmasi, koreksi setelah reload dan pemulihan detail tanpa order kedua', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoReady(page, url(env.storefrontUrl));
  const add = page.getByRole('button', { name: /Tambah ke Keranjang/i });
  await add.first().click();
  await page.goto(url(env.storefrontUrl, '/checkout'));
  await page.locator('#name').fill('Tamu Uji Pemulihan');
  await page.locator('#phone').fill('123456');
  const attempts = [];
  page.on('request', request => {
    if (request.method() === 'POST' && request.url().endsWith('/api/storefront/orders')) {
      attempts.push(request.postDataJSON().attemptKey);
    }
  });
  await page.route('**/api/storefront/orders', route => route.abort(), { times: 1 });
  await page.getByTestId('checkout-submit').click();
  await expect(page.getByTestId('checkout-retry')).toBeEnabled();
  await page.goto(url(env.storefrontUrl, '/cart'));
  await page.getByRole('link', { name: 'Periksa pesanan tertunda' }).click();
  const confirm = page.getByRole('button', { name: 'Buka pesanan tamu' });
  await expect(confirm).toBeVisible();
  await expect(page.locator('#name')).toHaveCount(0);
  await confirm.click();
  await expect(page.locator('#name')).toHaveValue('Tamu Uji Pemulihan');
  await page.getByTestId('checkout-retry').click();
  await expect(page.locator('#phone')).toBeEditable();
  await assertNoHorizontalOverflow(page, 'koreksi checkout');
  await page.locator('#phone').fill(uniquePhone());
  await page.route('**/api/storefront/orders/*', route => route.abort());
  await page.getByRole('button', { name: 'Kirim koreksi' }).click();
  await expect(page.getByRole('link', { name: 'Kembali ke checkout' })).toBeVisible();
  const detail = page.url();
  expect(await page.evaluate(pending)).toBe(1);
  await page.unroute('**/api/storefront/orders/*');
  await page.goto(url(env.storefrontUrl));
  await add.nth(1).click();
  const laterCart = await page.evaluate(key => localStorage.getItem(key), cart);
  expect(laterCart).toBeTruthy();
  await page.goto(url(env.storefrontUrl, '/checkout'));
  await confirm.click();
  await page.getByRole('button', { name: 'Buka pesanan', exact: true }).click();
  await expect(page).toHaveURL(detail);
  await expect(page.getByRole('heading', { name: /ORD-/ })).toBeVisible();
  await expect.poll(() => page.evaluate(pending)).toBe(0);
  expect(await page.evaluate(key => localStorage.getItem(key), cart)).toBe(laterCart);
  expect(attempts.length).toBe(3);
  expect(new Set(attempts).size).toBe(1);
});

test('Customer: cabut sesi lama via refresh tanpa mencabut login baru', async ({ page, request }) => {
  const headers = { 'X-Tenant-Host': env.tenantHost };
  const auth = url(env.apiUrl, '/api/storefront/auth');
  const login = async () => {
    const response = await request.post(`${auth}/login`, {
      headers, data: { identifier: env.customerEmail, password: env.customerPassword },
    });
    expect(response.status()).toBe(200);
    return (await response.json()).data;
  };
  const old = await login();
  const current = await login();
  const newer = await login();
  await page.goto(url(env.storefrontUrl));
  await page.evaluate(refresh => {
    localStorage.setItem('customer_access_token', 'expired');
    localStorage.setItem('customer_refresh_token', refresh);
  }, current.refreshToken);
  await page.goto(url(env.storefrontUrl, '/account/orders'));
  await expect(page.getByRole('button', { name: 'Keluar di perangkat ini' })).toBeVisible();
  const done = page.waitForResponse(response => response.url().endsWith('/auth/logout'));
  await page.getByRole('button', { name: 'Keluar dan akhiri sesi lama' }).click();
  expect((await done).status()).toBe(200);
  await expect(page.getByTestId('customer-session-invalid')).toHaveCount(0);
  await expect(page.getByTestId('customer-logout-warning')).toHaveCount(0);
  for (const [session, status] of [[old, 401], [current, 401], [newer, 200]]) {
    const result = await request.get(`${auth}/me`, { headers: { ...headers, Authorization: `Bearer ${session.accessToken}` } });
    expect(result.status()).toBe(status);
  }
});
