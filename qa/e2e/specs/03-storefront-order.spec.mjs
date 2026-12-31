import { test, expect } from 'playwright/test';
import { env, hasAdmin, url } from '../lib/env.mjs';
import {
  attachScreenshot,
  captureReceiptPng,
  fillField,
  gotoReady,
  loginAdmin,
  tinyPng,
  uniqueMarker,
  uniquePhone,
} from '../lib/helpers.mjs';

const ORDER_RE = /ORD-\d{8}-[A-F0-9]{6}/;
const RECEIPT_RE = /RCP-\d{8}-[A-F0-9]{6}/;
const RESI_RE = /JST-\d{8}-[A-F0-9]{6}/;
const TRACKING_PATH_RE = /\/track\/[a-f0-9]{64}/;

test.describe('Alur customer: checkout, QRIS, bukti bayar, verifikasi Admin, tracking', () => {
  test('Guest checkout sampai selesai, receipt PNG, tracking, dan bukti pembelian', async ({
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

    const home = await gotoReady(customer, url(env.storefrontUrl, '/'));
    expect(home.status(), 'Storefront status').toBeLessThan(400);

    await expect(
      customer.getByText(/fee jastip/i).first(),
      'Storefront belum menampilkan fee jastip; cek seed/etalase/implementasi',
    ).toBeVisible({ timeout: 15_000 });
    await attachScreenshot(customer, testInfo, 'storefront-menu');

    const addButton = customer
      .getByRole('button', { name: /Tambah ke Keranjang/i })
      .first();
    await expect(addButton, 'Tombol Tambah ke Keranjang tidak tersedia').toBeEnabled();
    await addButton.click();

    const cartLink = customer
      .getByRole('link', { name: /Lihat Keranjang|Keranjang/i })
      .first();
    await expect(cartLink, 'Link keranjang tidak muncul setelah menambah menu').toBeVisible();
    await cartLink.click();
    await expect(customer).toHaveURL(/\/cart(?:\?|$)/);
    await expect(
      customer.getByText(/Total fee jastip/i).first(),
      'Halaman cart tidak menampilkan pemisahan fee jastip',
    ).toBeVisible();
    await attachScreenshot(customer, testInfo, 'storefront-cart');

    const checkoutLink = customer
      .getByRole('link', { name: /Lanjut ke Checkout/i })
      .first();
    await expect(checkoutLink, 'Link Lanjut ke Checkout tidak tersedia').toBeVisible();
    await checkoutLink.click();
    await expect(customer).toHaveURL(/\/checkout(?:\?|$)/);

    await fillField(customer, /^nama$/i, customerName);
    await fillField(customer, /nomor hp|whatsapp|telepon/i, customerPhone);
    const noteField = customer.getByLabel(/catatan order/i).first();
    if (await noteField.count()) await noteField.fill(`Order E2E ${marker}`);
    await attachScreenshot(customer, testInfo, 'storefront-checkout');

    await customer.getByRole('button', { name: /Buat Order/i }).first().click();
    await expect(customer).toHaveURL(/\/order\//, { timeout: 20_000 });

    await expect(customer.getByRole('heading', { name: ORDER_RE })).toBeVisible();
    const orderBody = await customer.locator('body').innerText();
    const orderNumber = ORDER_RE.exec(orderBody)?.[0];
    expect(orderNumber, 'Nomor order berformat ORD-YYYYMMDD-HEX tidak tampil').toBeTruthy();
    await expect(
      customer.getByText(/Menunggu Pembayaran/i).first(),
      'Status order belum Menunggu Pembayaran',
    ).toBeVisible();
    await attachScreenshot(customer, testInfo, 'order-waiting-payment');
    const qris = customer.getByRole('img', { name: /QRIS pembayaran tenant/i });
    await expect(qris).toBeVisible();
    await expect.poll(() => qris.evaluate(img => img.naturalWidth), { message: 'Gambar QRIS tidak termuat' }).toBeGreaterThan(0);

    const fileInput = customer.getByLabel('File bukti bayar');
    await expect(customer.getByLabel('Catatan (opsional)')).toBeVisible();
    await expect(fileInput, 'Form unggah bukti bayar tidak ditemukan').toBeAttached();
    await fileInput.setInputFiles({
      name: `bukti-${marker}.png`,
      mimeType: 'image/png',
      buffer: tinyPng(),
    });

    await customer.getByLabel(/nama pengirim/i).fill('QA Pengirim');
    await customer
      .getByRole('button', { name: /Kirim Bukti Bayar/i })
      .first()
      .click();
    await expect(
      customer
        .getByText(/Bukti bayar terkirim|Menunggu verifikasi Admin Jastiper/i)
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
    await gotoReady(admin, url(env.backofficeUrl, '/admin/orders'));

    const search = admin
      .getByPlaceholder(/Cari nomor order/i)
      .or(admin.getByRole('searchbox'))
      .first();
    await expect(search, 'Pencarian order Admin tidak ada').toBeVisible();
    await search.fill(orderNumber);
    const orderLink = admin.locator('a', { hasText: orderNumber }).first();
    await expect(orderLink, 'Order baru tidak ditemukan di daftar Admin').toBeVisible({
      timeout: 20_000,
    });
    await orderLink.click();
    await expect(admin).toHaveURL(/\/admin\/orders\//);
    await attachScreenshot(admin, testInfo, 'admin-order-waiting');

    await admin
      .getByRole('button', { name: /Verifikasi Pembayaran/i })
      .first()
      .click();
    await expect(
      admin.getByText(/Pembayaran diverifikasi/i).first(),
      'Konfirmasi verifikasi pembayaran tidak tampil',
    ).toBeVisible({ timeout: 20_000 });

    const verifiedBody = await admin.locator('body').innerText();
    const receiptNumber = RECEIPT_RE.exec(verifiedBody)?.[0];
    const resiNumber = RESI_RE.exec(verifiedBody)?.[0];
    const trackingPath = TRACKING_PATH_RE.exec(verifiedBody)?.[0];
    expect(receiptNumber, 'Nomor receipt RCP-YYYYMMDD-HEX tidak terbit').toBeTruthy();
    expect(resiNumber, 'Nomor resi JST-YYYYMMDD-HEX tidak terbit').toBeTruthy();
    expect(trackingPath, 'Link tracking unik /track/<token> tidak tampil').toBeTruthy();
    await attachScreenshot(admin, testInfo, 'admin-order-verified');

    await admin.getByRole('button', { name: /Tandai Siap Diproses/i }).click();
    await expect(
      admin.getByRole('button', { name: /Proses Sendiri/i }),
      'Tombol Proses Sendiri tidak muncul setelah Siap Diproses',
    ).toBeVisible({ timeout: 20_000 });

    await admin.getByRole('button', { name: /Proses Sendiri/i }).click();
    await expect(
      admin.getByRole('heading', { name: /Unggah Bukti Pembelian/i }),
      'Form bukti pembelian tidak muncul setelah Proses Sendiri',
    ).toBeVisible({ timeout: 20_000 });
    const adminProofInput = admin.locator('input[type="file"]').first();
    await expect(adminProofInput).toBeAttached();
    await adminProofInput.setInputFiles({
      name: `bukti-pembelian-${marker}.png`,
      mimeType: 'image/png',
      buffer: tinyPng(),
    });
    await admin
      .getByRole('button', { name: /^Unggah Bukti$/i })
      .click();
    await expect(
      admin.getByText(/Bukti pembelian diunggah/i).first(),
      'Konfirmasi bukti pembelian diunggah tidak tampil',
    ).toBeVisible({ timeout: 20_000 });
    await admin
      .getByRole('button', { name: /Tandai Selesai/i })
      .first()
      .click();
    await expect(
      admin.getByText(/Order ditandai Selesai/i).first(),
      'Konfirmasi Selesai tidak tampil',
    ).toBeVisible({ timeout: 20_000 });
    await attachScreenshot(admin, testInfo, 'admin-order-completed');

    await customer.reload({ waitUntil: 'domcontentloaded' });
    await expect(
      customer.getByText(/Selesai/i).first(),
      'Customer belum melihat status Selesai',
    ).toBeVisible({ timeout: 20_000 });
    await expect(customer.getByText(receiptNumber).first()).toBeVisible();
    await expect(customer.getByText(resiNumber).first()).toBeVisible();
    await expect(
      customer.getByText(/Bukti pembelian hanya untuk order ini/i).first(),
      'Peringatan privasi bukti pembelian tidak tampil setelah bukti diunggah',
    ).toBeVisible();
    await attachScreenshot(customer, testInfo, 'customer-order-completed');
    await captureReceiptPng(customer, testInfo);
    const proof = customer.getByRole('img', { name: `bukti-pembelian-${marker}.png` });
    await expect(proof).toBeVisible();
    await expect.poll(() => proof.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);

    const genericTracking = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: 'id-ID',
    });
    const trackPage = await genericTracking.newPage();
    await gotoReady(trackPage, url(env.storefrontUrl, '/track'));
    await fillField(trackPage, /Nomor Resi/i, resiNumber);
    await fillField(trackPage, /Nomor HP\/WhatsApp saat order/i, customerPhone);
    await trackPage.getByRole('button', { name: /^Lacak Order$/i }).click();
    await expect(
      trackPage.getByText(new RegExp(orderNumber, 'i')).first(),
      'Tracking resi tidak menampilkan nomor order',
    ).toBeVisible({ timeout: 20_000 });
    await expect(trackPage.getByText(resiNumber).first()).toBeVisible();
    await expect(
      trackPage.getByText(/Bukti pembelian hanya untuk order ini/i).first(),
      'Peringatan privasi bukti pembelian tidak tampil di tracking',
    ).toBeVisible();
    await attachScreenshot(trackPage, testInfo, 'tracking-resi-detail');

    const tokenTracking = await browser.newContext({
      viewport: { width: 390, height: 844 },
      locale: 'id-ID',
    });
    const tokenPage = await tokenTracking.newPage();
    const tokenUrl = url(env.storefrontUrl, trackingPath);
    const tokenResponse = await gotoReady(tokenPage, tokenUrl);
    expect(tokenResponse.status(), 'Halaman tracking token status').toBeLessThan(400);
    await fillField(tokenPage, /Nomor HP\/WhatsApp/i, customerPhone);
    await tokenPage.getByRole('button', { name: /Lanjutkan/i }).click();
    await expect(
      tokenPage.getByText(new RegExp(orderNumber, 'i')).first(),
      'Tracking link unik tidak menampilkan order',
    ).toBeVisible({ timeout: 20_000 });
    await attachScreenshot(tokenPage, testInfo, 'tracking-token-detail');

    await tokenTracking.close();
    await genericTracking.close();
    await adminContext.close();
    await customerContext.close();
  });
});
