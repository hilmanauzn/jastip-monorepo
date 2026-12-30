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
    expect(text).not.toMatch(/nama customer|nomor hp customer|alamat customer/i);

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

    const claimButton = page.getByRole('button', { name: /klaim order/i }).first();
    if (!(await claimButton.count())) {
      test.skip(true, 'Tidak ada order pool; seed minimal satu order READY_TO_PROCESS');
    }
    await claimButton.click();
    await expect(
      page.getByText(/sudah diklaim|klaim berhasil|detail order/i).first(),
    ).toBeVisible({ timeout: 15_000 });
    await attachScreenshot(page, testInfo, 'rejastiper-claimed');

    const startButton = page.getByRole('button', { name: /mulai proses/i }).first();
    if (await startButton.count()) {
      await startButton.click();
      await expect(page.getByText(/diproses/i).first()).toBeVisible();
    }

    const fileInput = page.locator('input[type="file"]').first();
    if (await fileInput.count()) {
      await fileInput.setInputFiles({
        name: 'bukti-pembelian.png',
        mimeType: 'image/png',
        buffer: tinyPng(),
      });
      const upload = page
        .getByRole('button', { name: /unggah bukti|kirim bukti/i })
        .first();
      if (await upload.count()) await upload.click();
      await expect(
        page.getByText(/bukti pembelian diunggah|bukti.*terunggah/i).first(),
      ).toBeVisible({ timeout: 15_000 });
      await attachScreenshot(page, testInfo, 'rejastiper-proof-uploaded');
    }
  });
});
