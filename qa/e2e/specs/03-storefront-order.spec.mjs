import { test, expect } from 'playwright/test';
import { env, hasAdmin, url } from '../lib/env.mjs';
import {
  attachScreenshot,
  captureReceiptPng,
  fillField,
  loginAdmin,
  maybeConfirmDialog,
  tinyPng,
  uniqueMarker,
  uniquePhone,
} from '../lib/helpers.mjs';

test.describe('Alur customer: checkout, QRIS, bukti bayar, verifikasi Admin, tracking', () => {
  test('Guest checkout sampai tracking dengan receipt PNG dan resi', async ({
    browser,
  }, testInfo) => {
    test.skip(!hasAdmin(), 'Isi kredensial Admin untuk verifikasi pembayaran');

    const marker = uniqueMarker('CUST');
    const customerName = `QA Customer ${marker}`;
    const customerPhone = uniquePhone();
    const customerContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: 'id-ID',
    });
    const customer = await customerContext.newPage();

    const home = await customer.goto(url(env.storefrontUrl, '/'), {
      waitUntil: 'domcontentloaded',
    });
    expect(home.status(), 'Storefront status').toBeLessThan(400);

    await expect(
      customer.getByText(/fee jastip/i).first(),
      'Storefront belum menampilkan fee jastip; cek seed/etalase/implementasi',
    ).toBeVisible({ timeout: 15_000 });
    await attachScreenshot(customer, testInfo, 'storefront-menu');

    const addButtons = customer.getByRole('button', { name: /tambah|add/i });
    const addCount = await addButtons.count();
    expect(addCount, 'Tidak ada tombol Tambah menu di storefront').toBeGreaterThan(0);
    await addButtons.first().click();

    const cartLink = customer
      .getByRole('link', { name: /keranjang|lihat keranjang|cart/i })
      .first();
    if (await cartLink.count()) {
      await cartLink.click();
    } else {
      await customer.goto(url(env.storefrontUrl, '/cart'), {
        waitUntil: 'domcontentloaded',
      });
    }
    await expect(
      customer.getByText(/subtotal|total tagihan|fee jastip/i).first(),
      'Halaman cart tidak menampilkan ringkasan',
    ).toBeVisible();
    await attachScreenshot(customer, testInfo, 'storefront-cart');

    const checkoutLink = customer
      .getByRole('link', { name: /checkout|lanjut/i })
      .or(customer.getByRole('button', { name: /checkout|lanjut/i }))
      .first();
    if (await checkoutLink.count()) {
      await checkoutLink.click();
    } else {
      await customer.goto(url(env.storefrontUrl, '/checkout'), {
        waitUntil: 'domcontentloaded',
      });
    }

    await fillField(customer, /nama/i, customerName);
    await fillField(customer, /nomor hp|whatsapp|telepon/i, customerPhone);
    const noteField = customer.getByLabel(/catatan/i).first();
    if (await noteField.count()) await noteField.fill(`Order E2E ${marker}`);

    await customer.getByRole('button', { name: /buat order|pesan|checkout/i }).first().click();
    await expect(customer).toHaveURL(/\/order\//, { timeout: 20_000 });

    const orderBody = await customer.locator('body').innerText();
    const orderNumber = /(ORD-\d{8}-\d{6})/.exec(orderBody)?.[1];
    expect(orderNumber, 'Nomor order tidak tampil di halaman order').toBeTruthy();
    await expect(
      customer.getByText(/menunggu pembayaran/i).first(),
      'Status order belum Menunggu Pembayaran',
    ).toBeVisible();
    await attachScreenshot(customer, testInfo, 'order-waiting-payment');

    const fileInput = customer.locator('input[type="file"]').first();
    await expect(fileInput, 'Form unggah bukti bayar tidak ditemukan').toBeAttached();
    await fileInput.setInputFiles({
      name: `bukti-${marker}.png`,
      mimeType: 'image/png',
      buffer: tinyPng(),
    });

    const senderField = customer.getByLabel(/nama pengirim/i).first();
    if (await senderField.count()) await senderField.fill('QA Pengirim');
    await customer
      .getByRole('button', { name: /kirim bukti|unggah bukti/i })
      .first()
      .click();
    await expect(
      customer
        .getByText(/menunggu verifikasi|bukti.*terkirim|sudah dikirim/i)
        .first(),
      'Status pengiriman bukti bayar tidak tampil',
    ).toBeVisible({ timeout: 20_000 });
    await attachScreenshot(customer, testInfo, 'payment-proof-submitted');

    const adminContext = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      locale: 'id-ID',
    });
    const admin = await adminContext.newPage();
    await loginAdmin(admin);
    await admin.goto(url(env.backofficeUrl, '/admin/orders'), {
      waitUntil: 'domcontentloaded',
    });

    const search = admin
      .getByPlaceholder(/cari|search/i)
      .or(admin.getByRole('searchbox'))
      .first();
    if (await search.count()) {
      await search.fill(orderNumber);
      await search.press('Enter');
    }
    const orderEntry = admin.getByText(orderNumber).first();
    await expect(orderEntry, 'Order baru tidak ditemukan di daftar Admin').toBeVisible({
      timeout: 20_000,
    });
    await orderEntry.click();
    await expect(admin).toHaveURL(/\/admin\/orders\//);
    await attachScreenshot(admin, testInfo, 'admin-order-waiting');

    await admin
      .getByRole('button', { name: /verifikasi pembayaran/i })
      .first()
      .click();
    await maybeConfirmDialog(admin, /verifikasi|ya|lanjut/i);
    await expect(
      admin.getByText(/pembayaran diverifikasi/i).first(),
      'Status order tidak berubah menjadi Pembayaran Diverifikasi',
    ).toBeVisible({ timeout: 20_000 });
    const verifiedBody = await admin.locator('body').innerText();
    expect(verifiedBody, 'Nomor resi tidak terbit').toMatch(/JST-\d{8}-\d{6}/);
    await attachScreenshot(admin, testInfo, 'admin-order-verified');

    await customer.reload({ waitUntil: 'domcontentloaded' });
    await expect(
      customer.getByText(/pembayaran diverifikasi/i).first(),
      'Customer belum melihat status Pembayaran Diverifikasi',
    ).toBeVisible({ timeout: 20_000 });
    await expect(customer.getByText(/JST-\d{8}-\d{6}/).first()).toBeVisible();
    await captureReceiptPng(customer, testInfo);
    await attachScreenshot(customer, testInfo, 'customer-order-verified');

    const trackingLink = customer
      .getByRole('link', { name: /tracking|lacak|track/i })
      .first();
    await expect(trackingLink, 'Link tracking tidak tersedia di halaman order').toBeVisible();
    const trackingHref = await trackingLink.getAttribute('href');
    expect(trackingHref, 'Link tracking tidak memiliki href').toBeTruthy();
    const trackingUrl = new URL(trackingHref, customer.url()).toString();

    const trackingContext = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: 'id-ID',
    });
    const tracking = await trackingContext.newPage();
    await tracking.goto(trackingUrl, { waitUntil: 'domcontentloaded' });
    const phoneField = tracking
      .getByLabel(/nomor hp|whatsapp|telepon/i)
      .or(tracking.locator('input[type="tel"]'))
      .first();
    if (await phoneField.count()) {
      await phoneField.fill(customerPhone);
      await tracking
        .getByRole('button', { name: /lacak|lihat|verifikasi|track/i })
        .first()
        .click();
    }
    await expect(
      tracking.getByText(new RegExp(orderNumber, 'i')).first(),
      'Tracking tidak menampilkan nomor order setelah verifikasi nomor HP',
    ).toBeVisible({ timeout: 20_000 });
    await expect(tracking.getByText(/JST-\d{8}-\d{6}/).first()).toBeVisible();
    await expect(
      tracking.getByText(/privasi/i).first(),
      'Peringatan privasi bukti pembelian tidak tampil di tracking',
    ).toBeVisible();
    await attachScreenshot(tracking, testInfo, 'tracking-detail');

    await trackingContext.close();
    await adminContext.close();
    await customerContext.close();
  });
});
