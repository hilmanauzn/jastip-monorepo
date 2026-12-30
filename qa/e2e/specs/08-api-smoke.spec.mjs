import { test, expect } from 'playwright/test';
import { env, url } from '../lib/env.mjs';

const protectedEndpoints = [
  '/api/admin/orders',
  '/api/admin/reports/summary',
  '/api/admin/qris-accounts',
  '/api/rejastiper/orders',
  '/api/super-admin/tenants',
  '/api/super-admin/monitoring/summary',
];

test.describe('API smoke: anonim ditolak dan resolusi tenant', () => {
  for (const endpoint of protectedEndpoints) {
    test(`Anonim ditolak di ${endpoint}`, async ({ request }) => {
      const response = await request.get(url(env.apiUrl, endpoint), {
        headers: { Accept: 'application/json' },
      });
      expect(
        [401, 403],
        `${endpoint} harus 401/403 untuk anonim, bukan ${response.status()}`,
      ).toContain(response.status());
      const contentType = response.headers()['content-type'] || '';
      expect(contentType).toMatch(/application\/json/i);
      const body = await response.json();
      expect(body.success).toBe(false);
      expect(body.error).toBeTruthy();
      expect(JSON.stringify(body)).not.toMatch(/passwordHash|password_hash|stack/i);
    });
  }

  test('Storefront context dapat di-resolve via host tenant', async ({ request }) => {
    test.skip(
      !process.env.QA_TENANT_HOST,
      'Isi QA_TENANT_HOST (misalnya tenant-a.localhost) untuk uji resolusi host dev',
    );
    const response = await request.get(url(env.apiUrl, '/api/storefront/context'), {
      headers: {
        Accept: 'application/json',
        'X-Tenant-Host': process.env.QA_TENANT_HOST,
      },
    });
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.success).toBe(true);
    expect(body.data).toBeTruthy();
    expect(JSON.stringify(body)).not.toMatch(/passwordHash|password_hash/i);
  });

  test('Host tenant tidak dikenal menghasilkan 404', async ({ request }) => {
    test.skip(!process.env.QA_TENANT_HOST, 'Butuh QA_TENANT_HOST untuk mode dev');
    const response = await request.get(url(env.apiUrl, '/api/storefront/context'), {
      headers: {
        Accept: 'application/json',
        'X-Tenant-Host': `unknown-${Date.now()}.invalid`,
      },
    });
    expect(response.status()).toBe(404);
  });
});
