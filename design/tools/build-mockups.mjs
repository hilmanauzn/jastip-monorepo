import { callout, pageDoc, writeMockup } from './lib.mjs';
import { storefrontPages } from './pages-storefront.mjs';
import { authPages, backofficePages } from './pages-backoffice.mjs';
import { superPages } from './pages-super.mjs';
import { designSystemPage, receiptTemplate } from './pages-extras.mjs';

const groups = [
  {
    title: 'Storefront Customer (mobile-first)',
    note: 'Host: <slug>.jastip.example. Tidak ada tautan lintas tenant atau pemilihan jastiper.',
    pages: [
      ['storefront-catalog.html', '/', 'Katalog tenant: brand, pencarian, filter Toko, harga menu + fee jastip terpisah, bar keranjang sticky.', 'C-01, C-02, C-03, C-04'],
      ['storefront-cart.html', '/cart', 'Keranjang, ubah jumlah, ringkasan subtotal menu, total fee jastip, total tagihan.', 'C-04'],
      ['storefront-checkout.html', '/checkout', 'Guest checkout dan tautan akun opsional, validasi nama dan nomor HP/WA.', 'C-05, C-06'],
      ['storefront-order-waiting.html', '/order/[accessToken]', 'Order Menunggu Pembayaran: QRIS statis snapshot, unduh QRIS, unggah bukti bayar.', 'C-07, C-08, C-09'],
      ['storefront-order-verified.html', '/order/[accessToken]', 'Setelah verifikasi: receipt PNG, nomor resi, tautan tracking, timeline.', 'C-10'],
      ['storefront-track-verify.html', '/track, /track/[trackingToken]', 'Dua pintu masuk tracking: nomor resi + HP, atau token tracking + HP.', 'C-11, A-02'],
      ['storefront-track-detail.html', '/track/[trackingToken]', 'Tracking customer: status, timeline, receipt, bukti pembelian + peringatan privasi, state gagal.', 'C-11, C-12, C-13, A-07'],
      ['storefront-account.html', '/account/login, /account/register', 'Akun customer per tenant: login dan daftar.', 'C-06, A-05'],
      ['storefront-account-orders.html', '/account/orders, /account/orders/[id]', 'Riwayat order akun dan detail order customer.', 'C-06'],
      ['storefront-states.html', 'Semua state storefront', 'Etalase kosong, QRIS belum aktif, keranjang kosong, loading, error, 404 tenant, bukti bayar ditolak.', 'C-03, C-09; PAGES 2.1-2.5'],
      ['receipt-template.html', 'Receipt PNG', 'Template receipt 720px: item, harga menu dan fee terpisah, total, payment, resi. Pratinjau: receipt-sample.png.', 'A-04, AJ-09, C-10'],
    ],
  },
  {
    title: 'Backoffice Auth',
    note: 'Host: admin.jastip.example.',
    pages: [
      ['backoffice-login.html', '/login', 'Login staff; redirect berdasarkan peran atau ke select-tenant.', 'PAGES 3.1'],
      ['select-tenant.html', '/select-tenant', 'Pilih tenant aktif untuk Re-Jastiper multi-tenant.', 'RJ-01, RJ-02; PAGES 3.2'],
    ],
  },
  {
    title: 'Admin Jastiper',
    note: 'Backoffice operasional tenant. Verifikasi manual, receipt/resi otomatis, assign/self, QRIS, pengaturan.',
    pages: [
      ['admin-dashboard.html', '/admin/dashboard', 'Antrean kerja: perlu dicek, menunggu pembayaran, siap diproses, sedang diproses, kesiapan storefront.', 'AJ-01, AJ-07, AJ-16; PAGES 4.1'],
      ['admin-orders.html', '/admin/orders', 'Filter status, tanggal, pencarian; kartu order dengan status, pelaksana, resi, pagination.', 'AJ-07; PAGES 4.2'],
      ['admin-order-waiting.html', '/admin/orders/[id]', 'State WAITING_PAYMENT: item, kontak customer, bukti bayar, riwayat percobaan, aksi verifikasi/tolak/gagal.', 'AJ-08, AJ-09; PAGES 4.3'],
      ['admin-order-fulfillment.html', '/admin/orders/[id]', 'State READY_TO_PROCESS: receipt/resi terbit, Proses Sendiri, Assign ke Re-Jastiper.', 'AJ-10, AJ-11, AJ-16; PAGES 4.3'],
      ['admin-order-progress.html', '/admin/orders/[id]', 'State IN_PROCESS (SELF): assignment, unggah bukti pembelian, peringatan privasi.', 'AJ-12; PAGES 4.3'],
      ['admin-order-proof.html', '/admin/orders/[id]', 'State PURCHASE_PROOF_UPLOADED: cek bukti, Tandai Selesai, unggah bukti tambahan.', 'AJ-13; PAGES 4.3'],
      ['admin-dialogs.html', 'State dialog', 'Dialog verifikasi, tolak bukti bayar, gagal/kadaluarsa, assign Re-Jastiper, tandai selesai.', 'AJ-08, AJ-11, AJ-13, AJ-14; PAGES 4.3'],
      ['admin-menus.html', '/admin/menus', 'Tab Etalase Tenant: harga katalog + fee jastip terpisah, toggle ketersediaan, urutan, keluarkan.', 'AJ-04; PAGES 4.4'],
      ['admin-menus-global.html', '/admin/menus', 'Tab Katalog Global: cari menu global, filter Toko/kategori, Tambahkan ke Etalase, harga baca saja.', 'AJ-04; PAGES 4.4'],
      ['admin-menus-custom.html', '/admin/menus', 'Tab Menu Custom: daftar, tambah menu custom terkait Toko atau berdiri sendiri.', 'AJ-05; PAGES 4.4'],
      ['admin-rejastipers.html', '/admin/rejastipers', 'Daftar Re-Jastiper, status, assignment aktif, tambah/undang akun baru atau akun terdaftar, batas suspend/hapus.', 'AJ-15, AJ-18, A-06; PAGES 4.5'],
      ['admin-qris.html', '/admin/qris', 'QRIS aktif, ganti QRIS dengan konfirmasi snapshot order, riwayat dan aktifkan kembali.', 'AJ-06; PAGES 4.6'],
      ['admin-settings.html', '/admin/settings', 'Profil & branding, fee jastip flat per unit, fulfillment (assign manual, pool klaim), alamat storefront.', 'AJ-02, AJ-03, AJ-16; PAGES 4.7'],
      ['admin-reports.html', '/admin/reports', 'Laporan order selesai dan performa Re-Jastiper, mengikuti filter periode dan Toko.', 'AJ-17; masuk MVP via D-01'],
    ],
  },
  {
    title: 'Re-Jastiper',
    note: 'Backoffice Re-Jastiper; semua data mengikuti tenant aktif.',
    pages: [
      ['rejastiper-dashboard.html', '/rejastiper/dashboard', 'Tenant aktif, ringkasan pool/order aktif/selesai, pintasan, info pool tidak aktif.', 'RJ-01, RJ-02, RJ-03; PAGES 5.1'],
      ['rejastiper-pool.html', '/rejastiper/pool', 'Pool order tanpa data pribadi customer sebelum klaim, tombol Klaim Order, state 409.', 'RJ-04, RJ-05; PAGES 5.2'],
      ['rejastiper-orders.html', '/rejastiper/orders', 'Daftar order yang di-assign/diklaim, filter aktif dan riwayat.', 'RJ-06, RJ-09; PAGES 5.3'],
      ['rejastiper-order-detail.html', '/rejastiper/orders/[id]', 'State READY_TO_PROCESS: kontak customer terbuka setelah klaim, tombol Mulai Proses, tanpa aksi verifikasi/selesai/gagal.', 'RJ-07, RJ-10; PAGES 5.4'],
      ['rejastiper-order-upload.html', '/rejastiper/orders/[id]', 'State IN_PROCESS: unggah bukti pembelian dengan peringatan privasi.', 'RJ-08, RJ-09, RJ-10; PAGES 5.4'],
      ['rejastiper-order-completed.html', '/rejastiper/orders/[id]', 'State COMPLETED: status terminal hanya lihat, bukti pembelian, receipt/resi, tanpa aksi ubah status.', 'RJ-09, RJ-10; PAGES 5.4'],
    ],
  },
  {
    title: 'Super Admin',
    note: 'Backoffice platform; monitoring read-only dan tanpa aksi operasional tenant.',
    pages: [
      ['super-admin-dashboard.html', '/super-admin/dashboard', 'Ringkasan tenant, Toko, menu, order per status lintas tenant.', 'SA-08, SA-09; PAGES 6.1'],
      ['super-admin-tenants.html', '/super-admin/tenants', 'Daftar tenant, buat tenant + subdomain, aktifkan/suspend.', 'SA-01, SA-02; PAGES 6.2'],
      ['super-admin-tenant-detail.html', '/super-admin/tenants/[id]', 'Profil, domain, anggota/membership, QRIS metadata, ringkasan monitoring.', 'SA-03, SA-07; PAGES 6.3'],
      ['super-admin-domains.html', '/super-admin/domains', 'Daftar domain; custom domain ditandai belum tersedia di MVP.', 'SA-03, SA-11; PAGES 6.4'],
      ['super-admin-stores.html', '/super-admin/stores', 'Toko global: daftar, tambah/ubah, nonaktifkan dengan info dampak.', 'SA-04; PAGES 6.5'],
      ['super-admin-catalog.html', '/super-admin/catalog', 'Menu global: filter, tambah/ubah, harga katalog, nonaktifkan.', 'SA-05; PAGES 6.6'],
      ['super-admin-users.html', '/super-admin/users', 'Akun staff, buat akun, status, membership, tanpa password hash.', 'SA-06, SA-07; PAGES 6.7'],
      ['super-admin-monitoring.html', '/super-admin/monitoring', 'Order lintas tenant read-only, filter, banner read-only, tanpa bukti file.', 'SA-08, SA-09, SA-10; PAGES 6.8'],
      ['super-admin-monitoring-order.html', '/super-admin/monitoring/orders/[id]', 'Detail order read-only: item, status, timeline, metadata payment/receipt/resi.', 'SA-10; PAGES 6.8'],
    ],
  },
  {
    title: 'Design System',
    note: 'Spesimen token terang dan gelap, tipografi, komponen, dan status.',
    pages: [
      ['design-system.html', 'Specimen', 'Warna, tipografi, tombol, form, status, contoh pemisahan harga menu dan fee jastip, token mode gelap.', 'DESIGN.md §2'],
    ],
  },
];

const darkVariantSources = [
  ['storefront-catalog.html', 'storefront-catalog-dark.html', '/', 'Katalog tenant dalam mode gelap: media token, harga menu + fee jastip, bar keranjang sticky.', 'C-01, C-02, C-03, C-04; D-03'],
  ['storefront-cart.html', 'storefront-cart-dark.html', '/cart', 'Keranjang dan ringkasan dalam mode gelap.', 'C-04; D-03'],
  ['storefront-checkout.html', 'storefront-checkout-dark.html', '/checkout', 'Checkout guest dan ringkasan dalam mode gelap.', 'C-05, C-06; D-03'],
  ['storefront-track-verify.html', 'storefront-track-verify-dark.html', '/track, /track/[trackingToken]', 'Form verifikasi tracking dalam mode gelap.', 'C-11, A-02; D-03'],
  ['storefront-track-detail.html', 'storefront-track-detail-dark.html', '/track/[trackingToken]', 'Tracking detail, receipt PNG, dan bukti pembelian dalam mode gelap.', 'C-11, C-12, C-13, A-07; D-03'],
  ['admin-dashboard.html', 'admin-dashboard-dark.html', '/admin/dashboard', 'Dasbor Admin Jastiper dan antrean kerja dalam mode gelap.', 'AJ-01, AJ-07, AJ-16; D-03'],
  ['admin-reports.html', 'admin-reports-dark.html', '/admin/reports', 'Laporan Admin Jastiper (MVP) dalam mode gelap.', 'AJ-17; D-01, D-03'],
  ['rejastiper-dashboard.html', 'rejastiper-dashboard-dark.html', '/rejastiper/dashboard', 'Dasbor Re-Jastiper dalam mode gelap.', 'RJ-01, RJ-02, RJ-03; D-03'],
  ['rejastiper-pool.html', 'rejastiper-pool-dark.html', '/rejastiper/pool', 'Pool order Re-Jastiper dalam mode gelap.', 'RJ-04, RJ-05; D-03'],
  ['super-admin-dashboard.html', 'super-admin-dashboard-dark.html', '/super-admin/dashboard', 'Dasbor Super Admin dalam mode gelap.', 'SA-08, SA-09; D-03'],
  ['super-admin-monitoring.html', 'super-admin-monitoring-dark.html', '/super-admin/monitoring', 'Monitoring read-only Super Admin dalam mode gelap.', 'SA-08, SA-09, SA-10; D-03'],
];

groups.push({
  title: 'Mode Gelap (dark)',
  note: 'Varian gelap layar utama. Token memakai data-surface + data-theme="dark"; receipt PNG dan QRIS tetap di kanvas terang.',
  pages: darkVariantSources.map(([, darkFile, route, description, stories]) => [
    darkFile,
    route,
    description,
    stories,
  ]),
});

const extras = [
  ['design-system.html', designSystemPage],
  ['receipt-template.html', receiptTemplate],
];

const allPages = [...storefrontPages, ...authPages, ...backofficePages, ...superPages];
const pageByFile = new Map(allPages.map((page) => [page.file, page.html]));
for (const page of allPages) writeMockup(page.file, page.html);

for (const [file, html] of extras) {
  writeMockup(file, html);
}

const toDarkHtml = (html, sourceFile) => {
  let out = html;
  out = out.replace(/<title>(.*?)<\/title>/, '<title>$1 (Mode gelap)</title>');
  out = out.replace('<body class="mockup">', '<body class="mockup mockup-dark">');
  out = out.replaceAll('data-surface="storefront"', 'data-surface="storefront" data-theme="dark"');
  out = out.replaceAll('data-surface="backoffice"', 'data-surface="backoffice" data-theme="dark"');
  out = out.replace(
    '<span class="mockup-tag">Data contoh</span>',
    '<span class="mockup-tag">Mode gelap</span><span class="mockup-tag">Data contoh</span>',
  );
  out = out.replace(
    '<a href="index.html">Katalog mockup</a>',
    `<a href="${sourceFile}">Versi terang</a><a href="index.html">Katalog mockup</a>`,
  );
  return out;
};

for (const [sourceFile, darkFile] of darkVariantSources) {
  const sourceHtml = pageByFile.get(sourceFile);
  if (!sourceHtml) throw new Error(`Missing dark variant source: ${sourceFile}`);
  writeMockup(darkFile, toDarkHtml(sourceHtml, sourceFile));
}

const cardTitle = (description) => {
  const colon = description.indexOf(':');
  if (colon > 0) return description.slice(0, colon);
  const comma = description.indexOf(',');
  if (comma > 0) return description.slice(0, comma);
  const period = description.indexOf('.');
  return period > 0 ? description.slice(0, period) : description;
};

const gallerySections = groups
  .map(
    (group) => `<section class="mt-6">
      <div class="section-head">
        <h2>${group.title}</h2>
      </div>
      <p class="small muted">${group.note}</p>
      <div class="grid cols-2 mt-3">
        ${group.pages
          .map(
            ([file, route, description, stories]) => `<a class="card" href="${file}" style="text-decoration:none;color:inherit">
              <div class="between align-start">
                <strong style="font-size:15px">${cardTitle(description)}</strong>
                <span class="small" style="color:var(--accent-ink);font-weight:700;flex-shrink:0">Buka</span>
              </div>
              <div class="mono mt-2" style="color:var(--text-muted)">${route}</div>
              <p class="small muted mt-2" style="margin-bottom:6px">${description}</p>
              <div class="small"><strong>Trace:</strong> ${stories}</div>
              <div class="mono small mt-2" style="color:var(--text-muted)">${file}</div>
            </a>`,
          )
          .join('')}
      </div>
    </section>`,
  )
  .join('');

const galleryBody = `<main class="bo-app" data-surface="backoffice" style="padding:24px 16px 64px">
  <div class="sf-wrap" style="max-width:1120px">
    <div class="page-head">
      <div>
        <h1>Katalog Mockup NOTA</h1>
        <p>Semua layar utama konsep jastip multi-tenant white-label. Data di dalam mockup adalah data contoh, bukan data nyata.</p>
      </div>
      <div class="page-actions">
        <a class="btn secondary" href="design-system.html">Design system</a>
        <a class="btn secondary" href="receipt-template.html">Receipt</a>
        <a class="btn secondary" href="../README.md">Traceability</a>
      </div>
    </div>
    ${callout('info', 'Cara memeriksa.', 'Buka file di browser atau jalankan design/check.mjs untuk cek kontras, link, dan overflow mobile. Setiap file memuat label Data contoh.')}
    ${gallerySections}
  </div>
</main>`;

const gallery = pageDoc({
  title: 'Katalog mockup',
  route: 'Index semua layar',
  role: 'Designer',
  body: galleryBody,
});
writeMockup('index.html', gallery);

console.log(
  `Wrote ${allPages.length + extras.length + darkVariantSources.length + 1} mockup files to design/mockups`,
);
