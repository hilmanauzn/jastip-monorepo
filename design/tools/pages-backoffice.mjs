import {
  boShell,
  callout,
  dataTable,
  icon,
  kvList,
  money,
  options,
  orderItemsTable,
  pageDoc,
  sample,
  statusBadge,
  summaryBox,
  timeline,
} from './lib.mjs';

const pageHeader = (title, subtitle, actions = '') => `<div class="page-head">
  <div>
    <h1>${title}</h1>
    <p>${subtitle}</p>
  </div>
  ${actions ? `<div class="page-actions">${actions}</div>` : ''}
</div>`;

const breadcrumb = (href, label) => `<a class="breadcrumb" href="${href}">${icon('left', 16)}<span>${label}</span></a>`;

const menuTabs = (active) => {
  const tabs = [
    ['etalase', 'Etalase Tenant', 'admin-menus.html'],
    ['global', 'Katalog Global', 'admin-menus-global.html'],
    ['custom', 'Menu Custom', 'admin-menus-custom.html'],
  ];
  return `<nav class="tabs" aria-label="Bagian menu">${tabs
    .map(
      ([key, label, href]) =>
        `<a class="tab${key === active ? ' is-active' : ''}" href="${href}"${key === active ? ' aria-current="page"' : ''}>${label}</a>`,
    )
    .join('')}</nav>`;
};

const summaryHeader = (code, time) => `<div class="between wrap mb-3">
  <div>
    <span class="mono">${sample.order.number}</span>
    <h1 style="font-size:22px;margin:4px 0 0">${code}</h1>
    <p class="small muted" style="margin:2px 0 0">${time}</p>
  </div>
  ${statusBadge(code)}
</div>`;

const customerCard = () => `<section class="card">
  <h2 class="card-title">Kontak customer</h2>
  ${kvList([
    ['Nama', sample.customer.name],
    ['Nomor HP/WhatsApp', sample.customer.phone],
    ['Catatan', sample.order.items[0].note || '-'],
  ])}
</section>`;

const receiptResiEmpty = () => `<section class="card">
  <h2 class="card-title">Receipt dan resi</h2>
  ${callout('neutral', 'Belum terbit.', 'Receipt PNG dan nomor resi dibuat otomatis setelah pembayaran diverifikasi.', 'file')}
</section>`;

const receiptResiReady = () => `<section class="card">
  <h2 class="card-title">Receipt dan resi</h2>
  ${kvList([
    ['Receipt', `<span class="mono">${sample.order.receipt}</span>`],
    ['Resi', `<span class="mono">${sample.order.resi}</span>`],
    ['Terbit', '30 Des 2026, 14.18 WIB'],
  ])}
  <a class="btn secondary block mt-3" href="receipt-sample.png" download>${icon('download', 18)}<span>Unduh receipt (PNG)</span></a>
</section>`;

const timelineWaiting = () =>
  timeline([
    { time: '30 Des 2026, 14.05', title: 'Order dibuat', state: 'done' },
    { time: '30 Des 2026, 14.12', title: 'Bukti bayar diunggah', note: 'Menunggu verifikasi Admin Jastiper.', state: 'current' },
  ]);

const timelineReady = () =>
  timeline([
    { time: '30 Des 2026, 14.05', title: 'Order dibuat', state: 'done' },
    { time: '30 Des 2026, 14.18', title: 'Pembayaran diverifikasi', note: 'Receipt dan resi terbit.', state: 'done' },
    { time: '30 Des 2026, 14.25', title: 'Siap diproses', state: 'current' },
  ]);

const timelineProcess = () =>
  timeline([
    { time: '30 Des 2026, 14.05', title: 'Order dibuat', state: 'done' },
    { time: '30 Des 2026, 14.18', title: 'Pembayaran diverifikasi', state: 'done' },
    { time: '30 Des 2026, 14.25', title: 'Siap diproses', state: 'done' },
    { time: '30 Des 2026, 14.40', title: 'Diproses', note: 'Pelaksana: Admin Jastiper, sumber SELF.', state: 'current' },
  ]);

const timelineProof = () =>
  timeline([
    { time: '30 Des 2026, 14.05', title: 'Order dibuat', state: 'done' },
    { time: '30 Des 2026, 14.18', title: 'Pembayaran diverifikasi', state: 'done' },
    { time: '30 Des 2026, 14.25', title: 'Siap diproses', state: 'done' },
    { time: '30 Des 2026, 14.40', title: 'Diproses', state: 'done' },
    { time: '30 Des 2026, 15.05', title: 'Bukti pembelian diunggah', state: 'current' },
  ]);

const qrisSnapshotCard = () => `<section class="card">
  <h2 class="card-title">QRIS yang dipakai</h2>
  ${kvList([
    ['Label', sample.qris.label],
    ['Merchant', sample.qris.merchant],
    ['Snapshot', 'Ditentukan saat checkout'],
  ])}
  <p class="page-note mt-2" style="margin-bottom:0">Mengganti QRIS aktif tidak mengubah order ini.</p>
</section>`;

const paymentProofPlaceholder = (label = 'Bukti bayar customer (contoh, 4:3)') =>
  `<div class="proof" style="aspect-ratio:4/3;width:100%">${label}</div>`;

const orderList = [
  {
    number: 'ORD-20261230-000124',
    customer: 'Rani Puspita',
    total: 80000,
    code: 'WAITING_PAYMENT',
    time: '30 Des, 14.05',
    assignee: 'Belum ada',
    resi: 'Belum terbit',
    note: 'Bukti bayar menunggu verifikasi',
    href: 'admin-order-waiting.html',
  },
  {
    number: 'ORD-20261230-000123',
    customer: 'Fajar Nugraha',
    total: 50000,
    code: 'PAYMENT_VERIFIED',
    time: '30 Des, 13.50',
    assignee: 'Belum ada',
    resi: 'JST-20261230-482899',
    note: 'Siap ditandai Siap Diproses',
    href: 'admin-order-fulfillment.html',
  },
  {
    number: 'ORD-20261230-000122',
    customer: 'Sari Handayani',
    total: 60000,
    code: 'READY_TO_PROCESS',
    time: '30 Des, 13.20',
    assignee: 'Belum ada',
    resi: 'JST-20261230-482887',
    note: 'Bisa Proses Sendiri atau assign',
    href: 'admin-order-fulfillment.html',
  },
  {
    number: 'ORD-20261230-000121',
    customer: 'Dimas Saputra',
    total: 45000,
    code: 'IN_PROCESS',
    time: '30 Des, 12.55',
    assignee: 'Dimas A. (Re-Jastiper)',
    resi: 'JST-20261230-482873',
    note: 'Sedang dibeli pelaksana',
    href: 'admin-order-progress.html',
  },
  {
    number: 'ORD-20261230-000120',
    customer: 'Tika Lestari',
    total: 100000,
    code: 'PURCHASE_PROOF_UPLOADED',
    time: '30 Des, 12.30',
    assignee: 'Admin Jastiper (SELF)',
    resi: 'JST-20261230-482861',
    note: 'Perlu dicek sebelum Selesai',
    href: 'admin-order-proof.html',
  },
  {
    number: 'ORD-20261230-000119',
    customer: 'Agus Pratama',
    total: 70000,
    code: 'COMPLETED',
    time: '30 Des, 11.10',
    assignee: 'Dimas A. (Re-Jastiper)',
    resi: 'JST-20261230-482850',
    note: 'Selesai hari ini',
    href: 'admin-order-proof.html',
  },
  {
    number: 'ORD-20261230-000118',
    customer: 'Bayu Ramadhan',
    total: 35000,
    code: 'FAILED_EXPIRED',
    time: '30 Des, 10.15',
    assignee: 'Belum ada',
    resi: 'Belum terbit',
    note: 'Alasan: stok menu habis',
    href: 'admin-order-waiting.html',
  },
];

const orderCard = (order) => `<a class="order-card" href="${order.href}">
  <div class="order-card-top">
    <div>
      <h3 class="mono">${order.number}</h3>
      <span class="small muted">${order.customer} · ${order.time}</span>
    </div>
    ${statusBadge(order.code)}
  </div>
  <div class="order-card-meta">
    <span>${order.note}</span>
    <span>Pelaksana: ${order.assignee}</span>
    <span>Resi: <span class="mono">${order.resi}</span></span>
  </div>
  <div class="order-card-foot">
    <strong class="tabular">${money(order.total)}</strong>
    <span class="small" style="color:var(--accent-ink);font-weight:700">Buka detail</span>
  </div>
</a>`;

const adminShell = (current, body) => boShell({ role: 'admin', current, body });

/* ---------- Auth ---------- */

export const authPages = [
  {
    file: 'backoffice-login.html',
    html: pageDoc({
      title: 'Backoffice · Login',
      route: 'https://admin.jastip.example/login',
      role: 'Admin Jastiper / Re-Jastiper / Super Admin',
      body: `<main class="bo-app" data-surface="backoffice"><div class="auth-shell"><div class="card auth-card">
        <div class="row mb-3">
          <span class="brand-mark" aria-hidden="true">JP</span>
          <div><strong>Platform Jastip</strong><div class="small muted">Backoffice multi-peran</div></div>
        </div>
        <h1 style="font-size:22px;margin-bottom:4px">Masuk ke backoffice</h1>
        <p class="small muted">Gunakan akun staff yang dibuat Super Admin atau diundang Admin Jastiper.</p>
        <form class="form-grid mt-4" action="#" method="post">
          <div class="field">
            <label class="label" for="login-email">Email</label>
            <input class="input" id="login-email" type="email" autocomplete="username" placeholder="nama@tenant.example">
          </div>
          <div class="field">
            <label class="label" for="login-password">Password</label>
            <input class="input" id="login-password" type="password" autocomplete="current-password" placeholder="Password">
          </div>
          <button class="btn primary lg block" type="button">Masuk</button>
        </form>
        <p class="page-note mt-3" style="margin-bottom:0">Lupa password? Hubungi Super Admin. Tidak ada pendaftaran publik untuk akun staff.</p>
      </div></div></main>`,
    }),
  },
  {
    file: 'select-tenant.html',
    html: pageDoc({
      title: 'Backoffice · Pilih tenant aktif',
      route: 'https://admin.jastip.example/select-tenant',
      role: 'Re-Jastiper multi-tenant',
      body: `<main class="bo-app" data-surface="backoffice"><div class="auth-shell"><div class="card" style="width:100%;max-width:520px">
        <div class="row mb-3">
          <span class="brand-mark" aria-hidden="true">DA</span>
          <div><strong>${sample.rejastiper.name}</strong><div class="small muted">${sample.rejastiper.email}</div></div>
        </div>
        <h1 style="font-size:22px;margin-bottom:4px">Pilih tenant aktif</h1>
        <p class="small muted">Semua data order mengikuti tenant aktif. Anda bisa berpindah lagi dari menu akun.</p>
        <div class="tenant-list mt-4">
          <a class="tenant-option" href="rejastiper-dashboard.html">
            <div><strong>Dapur Jajan Bandung</strong><span>dapurjajan.jastip.example · Re-Jastiper</span></div>
            <span class="btn primary sm" aria-hidden="true">Pilih</span>
          </a>
          <a class="tenant-option" href="rejastiper-dashboard.html">
            <div><strong>Jastip Kampus Dago</strong><span>jastipdago.jastip.example · Re-Jastiper</span></div>
            <span class="btn secondary sm" aria-hidden="true">Pilih</span>
          </a>
        </div>
        <div class="callout info mt-4">
          ${icon('info', 18)}
          <div><strong>Isolasi tenant.</strong><span>Setelah memilih tenant, token aktif menyimpan tenant tersebut. Order tenant lain tidak terlihat.</span></div>
        </div>
        <a class="btn ghost block mt-3" href="backoffice-login.html">${icon('logout', 18)}<span>Keluar</span></a>
      </div></div></main>`,
    }),
  },
];

/* ---------- Admin Jastiper ---------- */

const adminDashboard = adminShell('dashboard', `
  ${pageHeader('Dasbor', `Tenant ${sample.tenant.name} · ${sample.dates.today}`, `<a class="btn secondary" href="storefront-catalog.html">${icon('store', 18)}<span>Lihat storefront</span></a>`)}

  ${callout('success', 'Storefront siap menerima order.', 'QRIS aktif: QRIS Utama. Etalase berisi 23 menu. Fee jastip Rp5.000 per unit.', 'shield')}

  <div class="detail-grid mt-4">
    <section class="card">
      <div class="between mb-3">
        <div><h2 class="card-title" style="margin:0">Perlu ditindak sekarang</h2><p class="small muted" style="margin:2px 0 0">Antrean kerja berdasarkan keputusan yang harus diambil.</p></div>
      </div>
      <div class="queue">
        <a class="queue-item" href="admin-orders.html">
          <span><span class="q-label">Verifikasi bukti bayar</span><span class="q-note">Payment SUBMITTED menunggu dicek manual</span></span>
          <span class="q-count attention">2</span>
        </a>
        <a class="queue-item" href="admin-order-proof.html">
          <span><span class="q-label">Cek bukti pembelian</span><span class="q-note">Order menunggu ditandai Selesai</span></span>
          <span class="q-count attention">1</span>
        </a>
        <a class="queue-item" href="admin-orders.html">
          <span><span class="q-label">Tandai Siap Diproses</span><span class="q-note">Pembayaran sudah diverifikasi</span></span>
          <span class="q-count">3</span>
        </a>
        <a class="queue-item" href="admin-orders.html">
          <span><span class="q-label">Menunggu pembayaran</span><span class="q-note">Tertua 6 jam · umur order</span></span>
          <span class="q-count warning">4</span>
        </a>
        <a class="queue-item" href="admin-orders.html">
          <span><span class="q-label">Sedang diproses</span><span class="q-note">Dikerjakan Admin sendiri atau Re-Jastiper</span></span>
          <span class="q-count">2</span>
        </a>
      </div>
      <hr class="divider">
      <div class="between wrap">
        <span class="small muted">5 order selesai hari ini</span>
        <a class="small" style="color:var(--accent-ink);font-weight:700" href="admin-orders.html">Lihat semua order</a>
      </div>
    </section>

    <div class="stack">
      <section class="card">
        <h2 class="card-title">Kesiapan storefront</h2>
        ${kvList([
          ['QRIS aktif', 'QRIS Utama'],
          ['Fee jastip', 'Rp5.000 / unit'],
          ['Etalase', '23 menu'],
          ['Pool klaim', 'Aktif'],
          ['Assign manual', 'Aktif'],
        ])}
        <a class="btn secondary block mt-3" href="admin-settings.html">Buka Pengaturan</a>
      </section>
      <section class="card">
        <h2 class="card-title">Order terbaru</h2>
        <div class="stack tight">
          ${orderList
            .slice(0, 3)
            .map(
              (order) => `<a class="tenant-option" href="${order.href}">
                <div class="grow"><strong class="mono" style="font-size:12px">${order.number}</strong><span>${order.customer} · ${money(order.total)}</span></div>
                ${statusBadge(order.code)}
              </a>`,
            )
            .join('')}
        </div>
        <a class="btn ghost block mt-3" href="admin-orders.html">Buka daftar order</a>
      </section>
    </div>
  </div>
`);

const adminOrders = adminShell('orders', `
  ${pageHeader('Order', `${sample.tenant.name} · semua order tenant`, `<a class="btn secondary" href="admin-dashboard.html">${icon('dashboard', 18)}<span>Dasbor</span></a>`)}

  <div class="toolbar">
    <div class="field grow">
      <label class="label" for="orders-search">Cari order</label>
      <input class="input" id="orders-search" type="search" placeholder="Nomor order, nama, atau nomor HP">
    </div>
    <div class="field compact">
      <label class="label" for="orders-status">Status</label>
      <select class="select" id="orders-status">${options(['Semua status', 'Menunggu Pembayaran', 'Perlu verifikasi', 'Siap Diproses', 'Diproses', 'Bukti Pembelian Diunggah', 'Selesai', 'Gagal/Kadaluarsa'], 'Semua status')}</select>
    </div>
    <div class="field compact">
      <label class="label" for="orders-from">Dari tanggal</label>
      <input class="input" id="orders-from" type="date" value="2026-12-01">
    </div>
    <div class="field compact">
      <label class="label" for="orders-to">Sampai tanggal</label>
      <input class="input" id="orders-to" type="date" value="2026-12-30">
    </div>
    <button class="btn primary" type="button">${icon('filter', 18)}<span>Terapkan filter</span></button>
  </div>

  <div class="stack">
    ${orderList.slice(0, 5).map(orderCard).join('')}
  </div>

  <div class="between mt-4 wrap">
    <span class="small muted">Menampilkan 1-5 dari 23 order</span>
    <div class="row">
      <button class="btn secondary sm" type="button" disabled>Sebelumnya</button>
      <span class="small muted">Halaman 1 dari 5</span>
      <a class="btn secondary sm" href="admin-orders.html">Berikutnya</a>
    </div>
  </div>
`);

const adminOrderWaiting = adminShell('orders', `
  ${breadcrumb('admin-orders.html', 'Kembali ke daftar order')}
  ${pageHeader(`Detail Order`, 'Verifikasi bukti bayar sebelum receipt dan resi terbit', `<a class="btn outline-danger" href="admin-dialogs.html#fail">${icon('alert', 18)}<span>Tandai Gagal/Kadaluarsa</span></a>`)}

  ${summaryHeader('Menunggu Pembayaran', 'Dibuat 30 Des 2026, 14.05 WIB')}

  <div class="detail-grid">
    <div class="stack">
      <section class="card">
        <h2 class="card-title">Item order</h2>
        ${orderItemsTable()}
        <hr class="divider">
        ${summaryBox()}
      </section>

      ${customerCard()}

      <section class="card" aria-labelledby="payment-review-title">
        <div class="between wrap mb-3">
          <h2 class="card-title" id="payment-review-title" style="margin:0">Verifikasi pembayaran</h2>
          <span class="status waiting">${icon('clock', 14)}<span>Menunggu Verifikasi</span></span>
        </div>
        <div class="grid cols-2">
          <div>${paymentProofPlaceholder()}</div>
          <div>
            ${kvList([
              ['Pengirim', 'Rani Puspita'],
              ['Nominal', '<span class="tabular">Rp80.000</span>'],
              ['Waktu unggah', '30 Des 2026, 14.12 WIB'],
              ['Status payment', 'SUBMITTED'],
            ])}
            <div class="callout info mt-3">
              ${icon('info', 18)}
              <div><strong>Cocokkan dengan mutasi QRIS.</strong><span>Verifikasi hanya untuk payment SUBMITTED milik order ini.</span></div>
            </div>
          </div>
        </div>
        <div class="row wrap mt-4">
          <a class="btn primary" href="admin-dialogs.html#verify">${icon('shield', 18)}<span>Verifikasi Pembayaran</span></a>
          <a class="btn outline-danger" href="admin-dialogs.html#reject">${icon('close', 18)}<span>Tolak Bukti Bayar</span></a>
        </div>
        <hr class="divider">
        <h3 class="card-title" style="font-size:14px">Riwayat percobaan</h3>
        <div class="stack tight">
          <div class="between small"><span class="muted">30 Des 2026, 14.02 · Ditolak</span><span>Alasan: nominal tidak sesuai</span></div>
          <div class="between small"><span class="muted">30 Des 2026, 14.12 · SUBMITTED</span><span>Menunggu verifikasi</span></div>
        </div>
      </section>

      <section class="card">
        <h2 class="card-title">Bukti pembelian</h2>
        ${callout('neutral', 'Belum ada bukti pembelian.', 'Bukti pembelian diunggah pelaksana setelah order Diproses.')}
      </section>
    </div>

    <div class="stack">
      ${receiptResiEmpty()}
      <section class="card">
        <h2 class="card-title">Assignment</h2>
        <p class="small muted">Belum ada pelaksana. Assign dan Proses Sendiri tersedia setelah status Siap Diproses.</p>
      </section>
      ${qrisSnapshotCard()}
      <section class="card">
        <h2 class="card-title">Timeline status</h2>
        ${timelineWaiting()}
      </section>
    </div>
  </div>
`);

const adminOrderFulfillment = adminShell('orders', `
  ${breadcrumb('admin-orders.html', 'Kembali ke daftar order')}
  ${pageHeader('Detail Order', 'Order siap diproses: pilih Proses Sendiri atau assign Re-Jastiper', `<a class="btn outline-danger" href="admin-dialogs.html#fail">${icon('alert', 18)}<span>Tandai Gagal/Kadaluarsa</span></a>`)}

  ${summaryHeader('Siap Diproses', 'Dibuat 30 Des 2026, 14.05 WIB')}

  <div class="detail-grid">
    <div class="stack">
      <section class="card">
        <h2 class="card-title">Item order</h2>
        ${orderItemsTable()}
        <hr class="divider">
        ${summaryBox()}
      </section>
      ${customerCard()}

      <section class="card" aria-labelledby="assignment-title">
        <div class="between wrap mb-3">
          <h2 class="card-title" id="assignment-title" style="margin:0">Assignment</h2>
          <span class="status ready">${icon('box', 14)}<span>Siap Diproses</span></span>
        </div>
        <div class="callout neutral mb-3">
          ${icon('users', 18)}
          <div><strong>Belum ada pelaksana.</strong><span>Proses Sendiri membuat assignment SELF dan status menjadi Diproses. Assign manual melepas assignment aktif sebelumnya (bila ada).</span></div>
        </div>
        <div class="row wrap">
          <a class="btn primary" href="admin-order-progress.html">${icon('cart', 18)}<span>Proses Sendiri</span></a>
          <a class="btn secondary" href="admin-dialogs.html#assign">${icon('users', 18)}<span>Assign ke Re-Jastiper</span></a>
        </div>
        <p class="page-note mt-3" style="margin-bottom:0">Tombol Assign nonaktif bila tenant mematikan izin assign manual.</p>
      </section>

      <section class="card">
        <h2 class="card-title">Bukti pembelian</h2>
        ${callout('neutral', 'Belum ada bukti pembelian.', 'Pelaksana mengunggah bukti setelah menandai order Diproses.')}
      </section>
    </div>

    <div class="stack">
      ${receiptResiReady()}
      <section class="card">
        <h2 class="card-title">Riwayat assignment</h2>
        ${kvList([
          ['Assignment aktif', 'Belum ada'],
          ['Sumber', '-'],
          ['Mulai', '-'],
        ])}
      </section>
      ${qrisSnapshotCard()}
      <section class="card">
        <h2 class="card-title">Timeline status</h2>
        ${timelineReady()}
      </section>
    </div>
  </div>
`);

const adminOrderProgress = adminShell('orders', `
  ${breadcrumb('admin-orders.html', 'Kembali ke daftar order')}
  ${pageHeader('Detail Order', 'Order sedang diproses oleh Admin Jastiper', `<a class="btn outline-danger" href="admin-dialogs.html#fail">${icon('alert', 18)}<span>Tandai Gagal/Kadaluarsa</span></a>`)}

  ${summaryHeader('Diproses', 'Dibuat 30 Des 2026, 14.05 WIB')}

  <div class="detail-grid">
    <div class="stack">
      <section class="card">
        <h2 class="card-title">Item order</h2>
        ${orderItemsTable()}
        <hr class="divider">
        ${summaryBox()}
      </section>
      ${customerCard()}

      <section class="card" aria-labelledby="proof-upload-title">
        <h2 class="card-title" id="proof-upload-title">Unggah bukti pembelian</h2>
        ${callout('warning', 'Bukti tampil ke customer di tracking.', 'Unggah bukti untuk order ini saja. Jangan sertakan data customer lain.', 'shield')}
        <form class="form-grid mt-3" action="#" method="post">
          <div class="field field-full">
            <span class="label">File bukti pembelian</span>
            <label class="upload-box" for="purchase-proof-file">
              ${icon('camera', 24)}
              <strong>Ambil foto atau pilih gambar</strong>
              <span class="small muted">JPG, PNG, WebP, atau PDF, maks 5 MB</span>
              <input class="sr-only" id="purchase-proof-file" type="file" accept="image/*,application/pdf">
            </label>
          </div>
          <button class="btn primary block field-full" type="button">${icon('upload', 18)}<span>Unggah Bukti Pembelian</span></button>
        </form>
        <p class="page-note mt-3" style="margin-bottom:0">Unggahan pertama mengubah status menjadi Bukti Pembelian Diunggah. <a href="admin-order-proof.html">Lihat state bukti diunggah</a>.</p>
      </section>
    </div>

    <div class="stack">
      ${receiptResiReady()}
      <section class="card">
        <h2 class="card-title">Assignment</h2>
        ${kvList([
          ['Pelaksana', `${sample.admin.name} (Anda)`],
          ['Sumber', 'SELF'],
          ['Mulai', '30 Des 2026, 14.40 WIB'],
        ])}
      </section>
      ${qrisSnapshotCard()}
      <section class="card">
        <h2 class="card-title">Timeline status</h2>
        ${timelineProcess()}
      </section>
    </div>
  </div>
`);

const adminOrderProof = adminShell('orders', `
  ${breadcrumb('admin-orders.html', 'Kembali ke daftar order')}
  ${pageHeader('Detail Order', 'Periksa bukti pembelian lalu tandai Selesai', `<a class="btn outline-danger" href="admin-dialogs.html#fail">${icon('alert', 18)}<span>Tandai Gagal/Kadaluarsa</span></a>`)}

  ${summaryHeader('Bukti Pembelian Diunggah', 'Dibuat 30 Des 2026, 14.05 WIB')}

  <div class="detail-grid">
    <div class="stack">
      <section class="card">
        <h2 class="card-title">Item order</h2>
        ${orderItemsTable()}
        <hr class="divider">
        ${summaryBox()}
      </section>
      ${customerCard()}

      <section class="card" aria-labelledby="proof-review-title">
        <div class="between wrap mb-3">
          <h2 class="card-title" id="proof-review-title" style="margin:0">Bukti pembelian</h2>
          <span class="status proof">${icon('file', 14)}<span>Perlu dicek</span></span>
        </div>
        <div class="proof-grid">
          <div class="proof">[Placeholder bukti 1: struk Seblak Bu Rini]</div>
          <div class="proof">[Placeholder bukti 2: struk Batagor Riri]</div>
        </div>
        <p class="page-note mt-2">Diunggah oleh ${sample.admin.name} (SELF), 30 Des 2026, 15.05 WIB. Tampil di tracking customer.</p>
        ${callout('warning', 'Privasi bukti pembelian.', 'Pastikan tidak ada data customer lain di gambar sebelum menandai Selesai.', 'shield')}
        <div class="row wrap mt-4">
          <a class="btn primary" href="admin-dialogs.html#complete">${icon('check', 18)}<span>Tandai Selesai</span></a>
          <a class="btn secondary" href="admin-order-progress.html">${icon('upload', 18)}<span>Unggah Bukti Tambahan</span></a>
        </div>
      </section>
    </div>

    <div class="stack">
      ${receiptResiReady()}
      <section class="card">
        <h2 class="card-title">Assignment</h2>
        ${kvList([
          ['Pelaksana', `${sample.admin.name} (Anda)`],
          ['Sumber', 'SELF'],
          ['Mulai', '30 Des 2026, 14.40 WIB'],
        ])}
      </section>
      ${qrisSnapshotCard()}
      <section class="card">
        <h2 class="card-title">Timeline status</h2>
        ${timelineProof()}
      </section>
    </div>
  </div>
`);

const adminMenusEtalase = boShell({
  role: 'admin',
  current: 'menus',
  body: `
  ${pageHeader('Menu', 'Atur etalase tenant dan menu custom', `<a class="btn primary" href="admin-menus-global.html">${icon('plus', 18)}<span>Tambah dari Katalog Global</span></a>`)}
  ${menuTabs('etalase')}
  ${callout('info', 'Fee jastip tenant Rp5.000 per unit.', 'Fee berlaku untuk semua menu tenant dan mengikuti pengaturan di <a href="admin-settings.html">Pengaturan</a>. Harga menu katalog tidak bisa diubah Admin Jastiper.')}
  <section class="card mt-4">
    <div class="between wrap mb-3">
      <h2 class="card-title" style="margin:0">Etalase Tenant</h2>
      <a class="btn secondary sm" href="admin-menus-custom.html">${icon('plus', 16)}<span>Buat Menu Custom</span></a>
    </div>
    ${dataTable(
      ['Menu', 'Toko', 'Harga katalog', 'Fee jastip', 'Tersedia', 'Urutan', 'Aksi'],
      [
        [
          '<strong>Seblak Jeletot</strong>',
          'Seblak Bu Rini',
          money(20000),
          `${money(5000)} / unit`,
          '<button class="switch is-on" type="button" role="switch" aria-checked="true" aria-label="Tersedia Seblak Jeletot"><span class="switch-track"></span><span class="small">Tersedia</span></button>',
          '<input class="input" style="min-height:40px;width:76px" type="number" value="1" aria-label="Urutan Seblak Jeletot">',
          '<button class="btn ghost sm" type="button">Keluarkan</button>',
        ],
        [
          '<strong>Batagor Riri Komplit</strong>',
          'Batagor Riri',
          money(25000),
          `${money(5000)} / unit`,
          '<button class="switch is-on" type="button" role="switch" aria-checked="true" aria-label="Tersedia Batagor Riri Komplit"><span class="switch-track"></span><span class="small">Tersedia</span></button>',
          '<input class="input" style="min-height:40px;width:76px" type="number" value="2" aria-label="Urutan Batagor Riri Komplit">',
          '<button class="btn ghost sm" type="button">Keluarkan</button>',
        ],
        [
          '<strong>Cireng Isi Ayam</strong>',
          'Seblak Bu Rini',
          money(15000),
          `${money(5000)} / unit`,
          '<button class="switch" type="button" role="switch" aria-checked="false" aria-label="Tersedia Cireng Isi Ayam"><span class="switch-track"></span><span class="small">Nonaktif</span></button>',
          '<input class="input" style="min-height:40px;width:76px" type="number" value="3" aria-label="Urutan Cireng Isi Ayam">',
          '<button class="btn ghost sm" type="button">Keluarkan</button>',
        ],
        [
          '<strong>Paket Oleh-oleh Dapur Jajan</strong><br><span class="small muted">Menu custom</span>',
          'Berdiri sendiri',
          money(45000),
          `${money(5000)} / unit`,
          '<button class="switch is-on" type="button" role="switch" aria-checked="true" aria-label="Tersedia Paket Oleh-oleh Dapur Jajan"><span class="switch-track"></span><span class="small">Tersedia</span></button>',
          '<input class="input" style="min-height:40px;width:76px" type="number" value="4" aria-label="Urutan Paket Oleh-oleh Dapur Jajan">',
          '<button class="btn ghost sm" type="button">Keluarkan</button>',
        ],
      ],
      { numeric: [2, 3] },
    )}
  </section>
  `,
});

const adminMenusGlobal = boShell({
  role: 'admin',
  current: 'menus',
  body: `
  ${pageHeader('Menu', 'Cari menu global dari Super Admin untuk ditambahkan ke etalase', `<a class="btn secondary" href="admin-menus.html">${icon('left', 18)}<span>Kembali ke etalase</span></a>`)}
  ${menuTabs('global')}
  <div class="toolbar">
    <div class="field grow">
      <label class="label" for="global-menu-search">Cari menu global</label>
      <input class="input" id="global-menu-search" type="search" placeholder="Nama menu atau Toko">
    </div>
    <div class="field compact">
      <label class="label" for="global-menu-store">Toko</label>
      <select class="select" id="global-menu-store">${options(['Semua Toko', 'Seblak Bu Rini', 'Batagor Riri'], 'Semua Toko')}</select>
    </div>
    <div class="field compact">
      <label class="label" for="global-menu-category">Kategori</label>
      <select class="select" id="global-menu-category">${options(['Semua kategori', 'Jajan', 'Minuman', 'Oleh-oleh'], 'Semua kategori')}</select>
    </div>
  </div>
  ${callout('info', 'Harga katalog hanya baca.', 'Admin Jastiper menambah margin lewat fee jastip tenant. Untuk menambah menu custom, buka tab Menu Custom.')}
  <section class="card mt-4">
    ${dataTable(
      ['Menu global', 'Toko', 'Kategori', 'Harga katalog', 'Aksi'],
      [
        [
          '<strong>Seblak Jeletot</strong><br><span class="small muted">Kuah pedas level 3, kerupuk, telur, ceker.</span>',
          'Seblak Bu Rini',
          'Jajan',
          money(20000),
          '<a class="btn secondary sm" href="admin-menus.html">Sudah di etalase</a>',
        ],
        [
          '<strong>Batagor Riri Komplit</strong><br><span class="small muted">Batagor dan siomay rebus, bumbu kacang.</span>',
          'Batagor Riri',
          'Jajan',
          money(25000),
          '<button class="btn primary sm" type="button">Tambahkan ke Etalase</button>',
        ],
        [
          '<strong>Kwotie Pangsit</strong><br><span class="small muted">Kwotie ayam dengan pangsit goreng.</span>',
          'Seblak Bu Rini',
          'Jajan',
          money(22000),
          '<button class="btn primary sm" type="button">Tambahkan ke Etalase</button>',
        ],
        [
          '<strong>Es Cincau Hijau</strong><br><span class="small muted">Cincau hijau, sirup gula, susu.</span>',
          'Seblak Bu Rini',
          'Minuman',
          money(12000),
          '<button class="btn primary sm" type="button">Tambahkan ke Etalase</button>',
        ],
      ],
      { numeric: [3] },
    )}
  </section>
  `,
});

const adminMenusCustom = boShell({
  role: 'admin',
  current: 'menus',
  body: `
  ${pageHeader('Menu', 'Kelola menu custom milik tenant', `<a class="btn secondary" href="admin-menus.html">${icon('left', 18)}<span>Kembali ke etalase</span></a>`)}
  ${menuTabs('custom')}
  ${callout('info', 'Menu custom milik tenant.', 'Menu custom boleh terkait Toko global aktif atau berdiri sendiri. Saat dibuat, menu otomatis masuk etalase tenant.')}

  <div class="grid cols-2 mt-4">
    <section class="card">
      <h2 class="card-title">Menu custom tenant</h2>
      ${dataTable(
        ['Menu', 'Toko', 'Harga', 'Status', 'Aksi'],
        [
          [
            '<strong>Paket Oleh-oleh Dapur Jajan</strong>',
            'Berdiri sendiri',
            money(45000),
            '<span class="status completed">' + icon('check', 14) + '<span>Aktif</span></span>',
            '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Nonaktifkan</button>',
          ],
          [
            '<strong>Seblak Rumahan Level 1</strong>',
            'Seblak Bu Rini',
            money(18000),
            '<span class="status completed">' + icon('check', 14) + '<span>Aktif</span></span>',
            '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Nonaktifkan</button>',
          ],
        ],
        { numeric: [2] },
      )}
    </section>

    <section class="card" aria-labelledby="custom-menu-form-title">
      <h2 class="card-title" id="custom-menu-form-title">Tambah Menu Custom</h2>
      <form class="form-grid" action="#" method="post">
        <div class="field">
          <label class="label" for="custom-name">Nama menu</label>
          <input class="input" id="custom-name" placeholder="Nama menu custom" required>
        </div>
        <div class="field">
          <label class="label" for="custom-description">Deskripsi</label>
          <textarea class="textarea" id="custom-description" placeholder="Deskripsi singkat menu"></textarea>
        </div>
        <div class="form-grid two">
          <div class="field">
            <label class="label" for="custom-category">Kategori</label>
            <input class="input" id="custom-category" placeholder="Contoh: Jajan">
          </div>
          <div class="field">
            <label class="label" for="custom-price">Harga</label>
            <input class="input" id="custom-price" type="number" min="0" inputmode="numeric" placeholder="0">
          </div>
        </div>
        <div class="field">
          <label class="label" for="custom-store">Toko (opsional)</label>
          <select class="select" id="custom-store">${options(['Berdiri sendiri', 'Seblak Bu Rini', 'Batagor Riri'], 'Berdiri sendiri')}</select>
          <span class="helper">Toko harus Toko global yang aktif.</span>
        </div>
        <div class="field">
          <label class="label" for="custom-image">Gambar (URL)</label>
          <input class="input" id="custom-image" type="url" placeholder="https://...">
        </div>
        <div class="row wrap">
          <button class="btn primary" type="button">Simpan Menu</button>
          <a class="btn secondary" href="admin-menus.html">Batal</a>
        </div>
      </form>
    </section>
  </div>
  `,
});

const adminRejastipers = boShell({
  role: 'admin',
  current: 'rejastipers',
  body: `
  ${pageHeader('Re-Jastiper', 'Kelola Re-Jastiper di tenant Dapur Jajan Bandung', `<a class="btn primary" href="#invite-panel">${icon('plus', 18)}<span>Tambah/Undang Re-Jastiper</span></a>`)}
  ${callout('warning', 'Suspend/hapus ditolak bila masih ada assignment aktif.', 'Lepaskan atau selesaikan assignment Re-Jastiper terlebih dahulu. Admin Jastiper hanya boleh mengelola membership RE_JASTIPER di tenant sendiri.', 'alert')}
  <section class="card mt-4">
    <h2 class="card-title">Daftar Re-Jastiper</h2>
    ${dataTable(
      ['Nama', 'Email', 'Nomor HP', 'Status', 'Assignment aktif', 'Aksi'],
      [
        [
          `<strong>${sample.rejastiper.name}</strong>`,
          sample.rejastiper.email,
          '0813-1111-2222',
          '<span class="status completed">' + icon('check', 14) + '<span>Aktif</span></span>',
          '2',
          '<button class="btn ghost sm" type="button" disabled title="Masih ada assignment aktif">Suspend</button> <button class="btn ghost sm" type="button" disabled title="Masih ada assignment aktif">Hapus dari tenant</button>',
        ],
        [
          '<strong>Tika Lestari</strong>',
          'tika@contoh.id',
          '0813-3333-4444',
          '<span class="status completed">' + icon('check', 14) + '<span>Aktif</span></span>',
          '0',
          '<button class="btn ghost sm" type="button">Suspend</button> <button class="btn ghost sm" type="button">Hapus dari tenant</button>',
        ],
        [
          '<strong>Bima Saputra</strong>',
          'bima@contoh.id',
          '0813-5555-6666',
          '<span class="status process">' + icon('clock', 14) + '<span>Ditangguhkan</span></span>',
          '0',
          '<button class="btn ghost sm" type="button">Aktifkan</button> <button class="btn ghost sm" type="button">Hapus dari tenant</button>',
        ],
      ],
      { numeric: [4] },
    )}
    <p class="page-note mt-3" style="margin-bottom:0">Baris dengan assignment aktif menampilkan tombol nonaktif dan alasan saat disentuh.</p>
  </section>

  <section class="card mt-4" id="invite-panel" aria-labelledby="invite-title">
    <h2 class="card-title" id="invite-title">Tambah/Undang Re-Jastiper</h2>
    <p class="small muted">Masukkan email. Jika email sudah terdaftar sebagai akun staff, sistem menambahkan membership RE_JASTIPER ke tenant ini tanpa membuat akun baru.</p>
    <form class="form-grid mt-3" action="#" method="post">
      <div class="field">
        <label class="label" for="invite-email">Email</label>
        <input class="input" id="invite-email" type="email" placeholder="nama@email.com" required>
      </div>
      <div class="callout neutral">
        ${icon('info', 18)}
        <div><strong>Jika email belum terdaftar.</strong><span>Isi nama, nomor HP, dan password awal untuk membuat akun Re-Jastiper baru.</span></div>
      </div>
      <div class="form-grid two">
        <div class="field">
          <label class="label" for="invite-name">Nama</label>
          <input class="input" id="invite-name" placeholder="Nama lengkap">
        </div>
        <div class="field">
          <label class="label" for="invite-phone">Nomor HP</label>
          <input class="input" id="invite-phone" inputmode="tel" placeholder="0812-3456-7890">
        </div>
        <div class="field">
          <label class="label" for="invite-password">Password awal</label>
          <input class="input" id="invite-password" type="password" autocomplete="new-password" placeholder="Password awal">
        </div>
      </div>
      ${callout('info', 'Tidak ada notifikasi email/WA di MVP.', 'Serahkan kredensial awal ke Re-Jastiper secara langsung. Password hash tidak pernah dikirim di response.')}
      <div class="row wrap">
        <button class="btn primary" type="button">Tambah ke Tenant</button>
        <a class="btn secondary" href="admin-rejastipers.html">Batal</a>
      </div>
    </form>
  </section>
  `,
});

const adminQris = boShell({
  role: 'admin',
  current: 'qris',
  body: `
  ${pageHeader('QRIS', 'Satu QRIS statis aktif per tenant, dengan riwayat tersimpan', `<a class="btn secondary" href="admin-settings.html">${icon('settings', 18)}<span>Pengaturan tenant</span></a>`)}
  ${callout('info', 'QRIS statis dan verifikasi manual.', 'Generate QRIS otomatis via PJSP dan QRIS dinamis belum tersedia di MVP.')}

  <div class="grid cols-2 mt-4">
    <section class="card">
      <div class="between mb-3">
        <h2 class="card-title" style="margin:0">QRIS aktif</h2>
        <span class="status completed">${icon('check', 14)}<span>Aktif</span></span>
      </div>
      <div class="row align-start wrap">
        <div class="qr-box" style="width:150px">${icon('qris', 42)}<span>Gambar QRIS<br>aktif tenant</span></div>
        <div class="grow">
          ${kvList([
            ['Label', sample.qris.label],
            ['Merchant', sample.qris.merchant],
            ['Aktif sejak', sample.qris.activeSince],
          ])}
          <a class="btn primary sm mt-3" href="#qris-form">${icon('refresh', 16)}<span>Ganti QRIS</span></a>
        </div>
      </div>
      <p class="page-note mt-3" style="margin-bottom:0">Order yang sudah dibuat memakai snapshot QRIS saat checkout.</p>
    </section>

    <section class="card" id="qris-form" aria-labelledby="qris-form-title">
      <h2 class="card-title" id="qris-form-title">Ganti QRIS</h2>
      <form class="form-grid" action="#" method="post">
        <div class="field">
          <span class="label">Gambar QRIS</span>
          <label class="upload-box" for="qris-file">
            ${icon('image', 24)}
            <strong>Unggah gambar QRIS</strong>
            <span class="small muted">JPEG atau PNG, maks 5 MB</span>
            <input class="sr-only" id="qris-file" type="file" accept="image/png,image/jpeg">
          </label>
        </div>
        <div class="field">
          <label class="label" for="qris-label">Label</label>
          <input class="input" id="qris-label" placeholder="Contoh: QRIS Utama">
        </div>
        <div class="field">
          <label class="label" for="qris-merchant">Nama merchant</label>
          <input class="input" id="qris-merchant" placeholder="Nama pada QRIS">
        </div>
        ${callout('warning', 'Mengganti QRIS tidak mengubah order lama.', 'Order yang masih menunggu pembayaran tetap memakai QRIS snapshot saat checkout. Hanya satu QRIS aktif per tenant.', 'alert')}
        <button class="btn primary block" type="button">Simpan QRIS Baru</button>
      </form>
    </section>
  </div>

  <section class="card mt-4">
    <h2 class="card-title">Riwayat QRIS</h2>
    ${dataTable(
      ['Label', 'Merchant', 'Aktif', 'Nonaktif', 'Aksi'],
      [
        [
          '<strong>QRIS Utama</strong>',
          sample.qris.merchant,
          sample.qris.activeSince,
          'Masih aktif',
          '<span class="small muted">Tidak ada aksi</span>',
        ],
        [
          'QRIS Lama 1',
          'Dapur Jajan Bandung',
          '1 Des 2026, 08.00 WIB',
          '28 Des 2026, 09.00 WIB',
          '<button class="btn secondary sm" type="button">Aktifkan Kembali</button>',
        ],
        [
          'QRIS Awal',
          'Dapur Jajan Bandung',
          '10 Nov 2026, 10.00 WIB',
          '1 Des 2026, 08.00 WIB',
          '<button class="btn secondary sm" type="button">Aktifkan Kembali</button>',
        ],
      ],
      {},
    )}
    <p class="page-note mt-3" style="margin-bottom:0">Riwayat tidak dihapus. Mengaktifkan kembali QRIS lama otomatis menonaktifkan QRIS yang sedang aktif.</p>
  </section>
  `,
});

const adminSettings = boShell({
  role: 'admin',
  current: 'settings',
  body: `
  ${pageHeader('Pengaturan', 'Profil storefront, fee jastip, dan fulfillment tenant', `<a class="btn secondary" href="storefront-catalog.html">${icon('store', 18)}<span>Pratinjau storefront</span></a>`)}

  <div class="detail-grid">
    <div class="stack">
      <section class="card" aria-labelledby="branding-title">
        <h2 class="card-title" id="branding-title">Profil & branding</h2>
        <form class="form-grid" action="#" method="post">
          <div class="field">
            <label class="label" for="settings-brand">Nama brand</label>
            <input class="input" id="settings-brand" value="${sample.tenant.name}">
          </div>
          <div class="field">
            <label class="label" for="settings-description">Deskripsi</label>
            <textarea class="textarea" id="settings-description">Jastip jajan viral Bandung. Dibelikan langsung, dipantau sampai selesai.</textarea>
          </div>
          <div class="form-grid two">
            <div class="field">
              <label class="label" for="settings-color">Warna utama</label>
              <div class="row">
                <span style="display:inline-block;width:48px;height:48px;border-radius:10px;background:#B93E1C;border:1px solid var(--surface-border-control)" aria-hidden="true"></span>
                <input class="input" id="settings-color" value="#B93E1C">
              </div>
              <span class="helper">Dapur Jajan Bandung memakai warna tenant sebagai aksen storefront. Sistem menyesuaikan kontras AA.</span>
            </div>
            <div class="field">
              <label class="label" for="settings-wa">Kontak WhatsApp</label>
              <input class="input" id="settings-wa" inputmode="tel" value="${sample.tenant.phone}">
            </div>
          </div>
          <div class="field">
            <span class="label">Logo tenant</span>
            <label class="upload-box" for="settings-logo">
              ${icon('image', 24)}
              <strong>Unggah logo</strong>
              <span class="small muted">PNG atau JPG. Saat ini memakai monogram inisial.</span>
              <input class="sr-only" id="settings-logo" type="file" accept="image/png,image/jpeg">
            </label>
          </div>
          <div class="row wrap">
            <button class="btn primary" type="button">Simpan Profil</button>
          </div>
        </form>
      </section>

      <section class="card" aria-labelledby="fee-title">
        <h2 class="card-title" id="fee-title">Fee jastip</h2>
        <form class="form-grid" action="#" method="post">
          <div class="field">
            <label class="label" for="settings-fee">Fee jastip flat per item (Rupiah)</label>
            <input class="input tabular" id="settings-fee" type="number" min="0" step="500" value="5000">
            <span class="helper">Satu nilai untuk semua menu tenant. Dihitung server-side per unit quantity dan disimpan sebagai snapshot di order.</span>
          </div>
          <div class="callout neutral">
            ${icon('info', 18)}
            <div><strong>Contoh perhitungan.</strong><span>Menu Rp20.000 × 2. Subtotal menu Rp40.000, fee jastip Rp5.000 × 2 = Rp10.000, total tagihan Rp50.000. Baris tetap terpisah.</span></div>
          </div>
          <div class="row wrap">
            <button class="btn primary" type="button">Simpan Fee</button>
          </div>
        </form>
      </section>

      <section class="card" aria-labelledby="fulfillment-title">
        <h2 class="card-title" id="fulfillment-title">Fulfillment</h2>
        <div class="stack">
          <button class="switch is-on" type="button" role="switch" aria-checked="true">
            <span class="switch-track"></span>
            <span><strong>Izin assign manual</strong><br><span class="small muted">Admin Jastiper dapat meng-assign order Siap Diproses ke Re-Jastiper.</span></span>
          </button>
          <button class="switch is-on" type="button" role="switch" aria-checked="true">
            <span class="switch-track"></span>
            <span><strong>Izin pool klaim</strong><br><span class="small muted">Re-Jastiper dapat melihat pool dan mengklaim order tanpa assignment aktif.</span></span>
          </button>
          <div class="row wrap">
            <button class="btn primary" type="button">Simpan Fulfillment</button>
          </div>
        </div>
      </section>
    </div>

    <div class="stack">
      <section class="card">
        <h2 class="card-title">Alamat storefront</h2>
        <div class="field">
          <label class="label" for="settings-url">Subdomain platform (read-only)</label>
          <div class="row">
            <input class="input mono" id="settings-url" value="https://${sample.tenant.domain}" readonly>
            <button class="btn secondary sm icon-only" type="button" aria-label="Salin alamat storefront">${icon('copy', 16)}</button>
          </div>
          <span class="helper">Perubahan slug dan domain lewat Super Admin.</span>
        </div>
        <p class="page-note mt-3" style="margin-bottom:0">Custom domain penuh belum tersedia di MVP.</p>
      </section>

      ${callout('warning', 'Perubahan belum tersimpan.', 'Simpan per bagian. Perubahan fee dan harga tidak mengubah order lama; order lama memakai snapshot.')}

      <section class="card">
        <h2 class="card-title">Ringkasan tenant</h2>
        ${kvList([
          ['Slug', `<span class="mono">${sample.tenant.slug}</span>`],
          ['Status tenant', 'ACTIVE'],
          ['Admin Jastiper', sample.admin.name],
          ['Fee jastip', 'Rp5.000 / unit'],
        ])}
      </section>
    </div>
  </div>
  `,
});

const adminReports = boShell({
  role: 'admin',
  current: 'reports',
  body: `
  ${pageHeader('Laporan', 'Ringkasan order dan performa Re-Jastiper', `<a class="btn secondary" href="admin-orders.html">${icon('order', 18)}<span>Daftar order</span></a>`)}
  ${callout('warning', 'Asumsi desain: route /admin/reports belum ada di docs/PAGES.md §7.', 'Halaman ini disertakan karena brief meminta laporan dan PRD AJ-17 berstatus Lanjutan. Perlu keputusan PM apakah masuk MVP atau ditunda.')}
  <div class="toolbar mt-4">
    <div class="field compact">
      <label class="label" for="report-from">Dari tanggal</label>
      <input class="input" id="report-from" type="date" value="2026-12-01">
    </div>
    <div class="field compact">
      <label class="label" for="report-to">Sampai tanggal</label>
      <input class="input" id="report-to" type="date" value="2026-12-30">
    </div>
    <div class="field compact">
      <label class="label" for="report-store">Toko</label>
      <select class="select" id="report-store">${options(['Semua Toko', 'Seblak Bu Rini', 'Batagor Riri'], 'Semua Toko')}</select>
    </div>
    <button class="btn primary" type="button">${icon('filter', 18)}<span>Terapkan</span></button>
  </div>
  <div class="mini-grid four">
    <div class="mini-stat"><span>Order selesai</span><strong>18</strong></div>
    <div class="mini-stat"><span>Nilai order selesai</span><strong>Rp1.240.000</strong></div>
    <div class="mini-stat"><span>Total fee jastip</span><strong>Rp210.000</strong></div>
    <div class="mini-stat"><span>Order gagal</span><strong>2</strong></div>
  </div>
  <div class="grid cols-2 mt-4">
    <section class="card">
      <h2 class="card-title">Performa Re-Jastiper</h2>
      ${dataTable(
        ['Re-Jastiper', 'Order selesai', 'Order aktif', 'Terakhir aktif'],
        [
          ['<strong>Dimas Anggara</strong>', '11', '2', '30 Des 2026, 15.02'],
          ['<strong>Tika Lestari</strong>', '5', '0', '29 Des 2026, 18.40'],
          ['<strong>Admin Jastiper (SELF)</strong>', '2', '1', '30 Des 2026, 14.40'],
        ],
        { numeric: [1, 2] },
      )}
      <p class="page-note mt-3" style="margin-bottom:0">Data contoh. Filter periode dan Toko menghitung ulang angka di server.</p>
    </section>
    <section class="card">
      <h2 class="card-title">Menu terlaris (jumlah item)</h2>
      <div class="stack tight">
        <div class="meter">
          <div class="stat-line"><span>Seblak Jeletot</span><span class="tabular">12 item</span></div>
          <div class="meter-track"><div class="meter-fill" style="width:100%"></div></div>
        </div>
        <div class="meter">
          <div class="stat-line"><span>Batagor Riri Komplit</span><span class="tabular">7 item</span></div>
          <div class="meter-track"><div class="meter-fill" style="width:58%"></div></div>
        </div>
        <div class="meter">
          <div class="stat-line"><span>Paket Oleh-oleh</span><span class="tabular">3 item</span></div>
          <div class="meter-track"><div class="meter-fill" style="width:25%"></div></div>
        </div>
      </div>
      <p class="page-note mt-3" style="margin-bottom:0">Angka persis ditampilkan; bar hanya penegas urutan.</p>
    </section>
  </div>
  `,
});

/* ---------- Admin dialogs ---------- */

const adminDialogs = `<main class="bo-app" data-surface="backoffice" style="padding:24px 16px">
  <div class="sf-wrap">
    <a class="breadcrumb" href="admin-orders.html">${icon('left', 16)}<span>Kembali ke daftar order</span></a>
    <div class="page-head">
      <div><h1>State dialog aksi Admin Jastiper</h1><p>Semua dialog dapat ditutup dengan Escape dan mengembalikan fokus ke tombol pemicu.</p></div>
    </div>

    <div class="grid cols-2">
      <section class="dialog-card" id="verify">
        <h2>Verifikasi pembayaran</h2>
        <p class="small muted">Order ${sample.order.number}</p>
        <p>Verifikasi bukti bayar <strong>Rp80.000</strong> dari <strong>Rani Puspita</strong>?</p>
        ${callout('info', 'Setelah diverifikasi.', 'Status menjadi Pembayaran Diverifikasi. Receipt PNG dan nomor resi dibuat otomatis dalam transaksi yang sama.')}
        <div class="dialog-actions">
          <a class="btn secondary" href="admin-order-waiting.html">Batal</a>
          <button class="btn primary" type="button">${icon('shield', 18)}<span>Verifikasi Pembayaran</span></button>
        </div>
      </section>

      <section class="dialog-card" id="reject">
        <h2>Tolak bukti bayar</h2>
        <p class="small muted">Order tetap Menunggu Pembayaran. Customer bisa mengunggah bukti baru.</p>
        <div class="field">
          <label class="label" for="reject-reason">Alasan penolakan (wajib)</label>
          <textarea class="textarea" id="reject-reason" placeholder="Contoh: nominal tidak sesuai total tagihan"></textarea>
          <span class="helper">Alasan tampil ke customer di halaman order.</span>
        </div>
        <div class="dialog-actions">
          <a class="btn secondary" href="admin-order-waiting.html">Batal</a>
          <button class="btn danger" type="button">Tolak Bukti Bayar</button>
        </div>
      </section>

      <section class="dialog-card" id="fail">
        <h2>Tandai Gagal/Kadaluarsa</h2>
        ${callout('warning', 'Status terminal.', 'Order tidak bisa diubah lagi di MVP. Assignment aktif dilepas. Refund di luar sistem.', 'alert')}
        <div class="field">
          <label class="label" for="fail-reason">Alasan (wajib)</label>
          <textarea class="textarea" id="fail-reason" placeholder="Contoh: stok menu habis dan tidak ada pengganti"></textarea>
          <span class="helper">Alasan tampil ke customer di tracking.</span>
        </div>
        <div class="dialog-actions">
          <a class="btn secondary" href="admin-order-waiting.html">Batal</a>
          <button class="btn danger" type="button">Tandai Gagal/Kadaluarsa</button>
        </div>
      </section>

      <section class="dialog-card" id="assign">
        <h2>Assign ke Re-Jastiper</h2>
        <p class="small muted">Order ${sample.order.number} · status Siap Diproses</p>
        <div class="field">
          <label class="label" for="assign-member">Pilih Re-Jastiper aktif</label>
          <select class="select" id="assign-member">${options(['Dimas Anggara · 2 assignment aktif', 'Tika Lestari · 0 assignment aktif'], 'Dimas Anggara · 2 assignment aktif')}</select>
          <span class="helper">Hanya membership RE_JASTIPER aktif di tenant ini yang tampil.</span>
        </div>
        ${callout('info', 'Jika sudah ada assignment aktif.', 'Assignment lama dilepas menjadi RELEASED, lalu assignment baru dibuat dengan sumber MANUAL_ASSIGN.')}
        <div class="dialog-actions">
          <a class="btn secondary" href="admin-order-fulfillment.html">Batal</a>
          <button class="btn primary" type="button">Assign Order</button>
        </div>
      </section>

      <section class="dialog-card" id="complete">
        <h2>Tandai Selesai</h2>
        <p class="small muted">Order ${sample.order.number}</p>
        <p>Order sudah memiliki bukti pembelian. Tandai <strong>Selesai</strong>?</p>
        ${callout('warning', 'Status terminal.', 'Setelah Selesai, status tidak bisa diubah lagi di MVP. Assignment aktif menjadi COMPLETED.', 'alert')}
        <div class="dialog-actions">
          <a class="btn secondary" href="admin-order-proof.html">Batal</a>
          <button class="btn primary" type="button">${icon('check', 18)}<span>Tandai Selesai</span></button>
        </div>
      </section>
    </div>
  </div>
</main>`;

/* ---------- Re-Jastiper ---------- */

const rejastiperDashboard = boShell({
  role: 'rejastiper',
  current: 'dashboard',
  body: `
  ${pageHeader(`Dasbor Re-Jastiper`, `Tenant aktif: ${sample.tenant.name}`, `<a class="btn secondary" href="select-tenant.html">${icon('users', 18)}<span>Pindah Tenant</span></a>`)}
  <div class="mini-grid four">
    <a class="mini-stat" href="rejastiper-pool.html" style="text-decoration:none"><span>Pool tersedia</span><strong>3</strong></a>
    <a class="mini-stat" href="rejastiper-orders.html" style="text-decoration:none"><span>Order aktif saya</span><strong>2</strong></a>
    <a class="mini-stat" href="rejastiper-orders.html" style="text-decoration:none"><span>Selesai</span><strong>14</strong></a>
    <div class="mini-stat"><span>Tenant aktif</span><strong style="font-size:15px">${sample.tenant.name}</strong></div>
  </div>
  ${callout('success', 'Pool klaim aktif di tenant ini.', 'Order Siap Diproses tanpa assignment muncul di Pool Order. Data pribadi customer baru terlihat setelah klaim.', 'box')}
  <div class="grid cols-2 mt-4">
    <section class="card">
      <div class="between mb-3">
        <h2 class="card-title" style="margin:0">Order aktif saya</h2>
        <a class="small" style="color:var(--accent-ink);font-weight:700" href="rejastiper-orders.html">Semua order</a>
      </div>
      <div class="stack tight">
        <a class="tenant-option" href="rejastiper-order-detail.html">
          <div class="grow"><strong class="mono" style="font-size:12px">ORD-20261230-000122</strong><span>3 item · Siap Diproses</span></div>
          ${statusBadge('READY_TO_PROCESS')}
        </a>
        <a class="tenant-option" href="rejastiper-order-upload.html">
          <div class="grow"><strong class="mono" style="font-size:12px">ORD-20261230-000121</strong><span>3 item · Diproses</span></div>
          ${statusBadge('IN_PROCESS')}
        </a>
      </div>
    </section>
    <section class="card">
      <h2 class="card-title">Pintasan</h2>
      <div class="stack tight">
        <a class="btn secondary block" href="rejastiper-pool.html">${icon('box', 18)}<span>Lihat Pool Order (3)</span></a>
        <a class="btn secondary block" href="rejastiper-orders.html">${icon('order', 18)}<span>Buka Order Saya</span></a>
      </div>
      <p class="page-note mt-3" style="margin-bottom:0">Re-Jastiper tidak bisa memverifikasi pembayaran, menandai Selesai, atau menandai Gagal/Kadaluarsa.</p>
    </section>
  </div>
  `,
});

const rejastiperPool = boShell({
  role: 'rejastiper',
  current: 'pool',
  body: `
  ${pageHeader('Pool Order', 'Order Siap Diproses tanpa assignment di tenant aktif')}
  ${callout('info', 'Data customer disembunyikan sebelum klaim.', 'Kartu pool hanya menampilkan nomor order, ringkasan item, catatan, dan waktu masuk pool. Klaim bersifat atomik; satu order hanya bisa diklaim satu Re-Jastiper.')}
  <div class="stack mt-4">
    <article class="card">
      <div class="between wrap">
        <div>
          <span class="mono">ORD-20261230-000122</span>
          <h2 class="card-title" style="margin:4px 0 0">3 item · 2 menu</h2>
        </div>
        <span class="status ready">${icon('box', 14)}<span>Siap Diproses</span></span>
      </div>
      <hr class="divider">
      ${kvList([
        ['Ringkasan item', 'Seblak Jeletot ×2, Batagor Riri Komplit ×1'],
        ['Catatan order', 'Level 3, tanpa sosis'],
        ['Masuk pool', '30 Des 2026, 13.50 WIB · 15 menit lalu'],
        ['Data customer', 'Disamarkan sampai klaim'],
      ])}
      <div class="row wrap mt-4">
        <a class="btn primary" href="rejastiper-order-detail.html">Klaim Order</a>
        <span class="small muted">Setelah klaim berhasil, Anda diarahkan ke detail order.</span>
      </div>
    </article>
    <article class="card">
      <div class="between wrap">
        <div>
          <span class="mono">ORD-20261230-000117</span>
          <h2 class="card-title" style="margin:4px 0 0">2 item · 1 menu</h2>
        </div>
        <span class="status ready">${icon('box', 14)}<span>Siap Diproses</span></span>
      </div>
      <hr class="divider">
      ${kvList([
        ['Ringkasan item', 'Batagor Riri Komplit ×2'],
        ['Catatan order', '-'],
        ['Masuk pool', '30 Des 2026, 12.40 WIB · 1 jam lalu'],
        ['Data customer', 'Disamarkan sampai klaim'],
      ])}
      <div class="row wrap mt-4">
        <a class="btn primary" href="rejastiper-order-detail.html">Klaim Order</a>
      </div>
    </article>
  </div>
  ${callout('warning', 'Bila kalah cepat (409).', 'Pesan: Order sudah diklaim Re-Jastiper lain. Daftar pool dimuat ulang; order hilang dari daftar.', 'alert')}
  `,
});

const rejastiperOrders = boShell({
  role: 'rejastiper',
  current: 'orders',
  body: `
  ${pageHeader('Order Saya', 'Order yang di-assign manual atau Anda klaim di tenant aktif')}
  <div class="chips mb-3" role="group" aria-label="Filter order saya">
    <button class="chip is-active" type="button">Aktif</button>
    <button class="chip" type="button">Riwayat</button>
  </div>
  <div class="stack">
    <a class="order-card" href="rejastiper-order-detail.html">
      <div class="order-card-top">
        <div><h3 class="mono">ORD-20261230-000122</h3><span class="small muted">3 item · 2 menu</span></div>
        ${statusBadge('READY_TO_PROCESS')}
      </div>
      <div class="order-card-meta">
        <span>Ditugaskan Admin Jastiper · 30 Des 2026, 14.30</span>
        <span>Resi: <span class="mono">JST-20261230-482887</span></span>
      </div>
      <div class="order-card-foot">
        <span class="small muted">Mulai proses untuk melihat kontak customer</span>
        <span class="small" style="color:var(--accent-ink);font-weight:700">Buka detail</span>
      </div>
    </a>
    <a class="order-card" href="rejastiper-order-upload.html">
      <div class="order-card-top">
        <div><h3 class="mono">ORD-20261230-000121</h3><span class="small muted">3 item · 2 menu</span></div>
        ${statusBadge('IN_PROCESS')}
      </div>
      <div class="order-card-meta">
        <span>Diklaim dari pool · 30 Des 2026, 14.15</span>
        <span>Resi: <span class="mono">JST-20261230-482873</span></span>
      </div>
      <div class="order-card-foot">
        <span class="small muted">Unggah bukti pembelian</span>
        <span class="small" style="color:var(--accent-ink);font-weight:700">Buka detail</span>
      </div>
    </a>
    <a class="order-card" href="rejastiper-order-completed.html">
      <div class="order-card-top">
        <div><h3 class="mono">ORD-20261230-000119</h3><span class="small muted">2 item · 1 menu</span></div>
        ${statusBadge('COMPLETED')}
      </div>
      <div class="order-card-meta">
        <span>Diklaim dari pool · 30 Des 2026, 11.10</span>
        <span>Resi: <span class="mono">JST-20261230-482850</span></span>
      </div>
      <div class="order-card-foot">
        <span class="small muted">Selesai</span>
        <span class="small" style="color:var(--accent-ink);font-weight:700">Lihat detail</span>
      </div>
    </a>
  </div>
  `,
});

const rejastiperOrderDetail = boShell({
  role: 'rejastiper',
  current: 'orders',
  body: `
  ${breadcrumb('rejastiper-orders.html', 'Kembali ke Order Saya')}
  ${pageHeader('Detail Order', 'Order Siap Diproses milik Anda')}
  ${summaryHeader('Siap Diproses', 'Ditugaskan 30 Des 2026, 14.30 WIB')}

  <div class="detail-grid">
    <div class="stack">
      <section class="card">
        <h2 class="card-title">Item order</h2>
        ${orderItemsTable()}
        <hr class="divider">
        ${summaryBox()}
        <p class="page-note mt-2" style="margin-bottom:0">Total dibayar customer. Anda hanya perlu membeli item sesuai daftar.</p>
      </section>

      ${customerCard()}

      <section class="card" aria-labelledby="start-title">
        <h2 class="card-title" id="start-title">Aksi order</h2>
        ${callout('info', 'Kontak customer sudah terbuka setelah order menjadi milik Anda.', 'Setelah menekan Mulai Proses, status menjadi Diproses dan form unggah bukti pembelian tersedia.')}
        <div class="row wrap mt-3">
          <a class="btn primary" href="rejastiper-order-upload.html">${icon('cart', 18)}<span>Mulai Proses</span></a>
        </div>
        <p class="page-note mt-3" style="margin-bottom:0">Re-Jastiper tidak memiliki tombol verifikasi pembayaran, Selesai, atau Gagal/Kadaluarsa.</p>
      </section>

      <section class="card">
        <h2 class="card-title">Bukti pembelian</h2>
        ${callout('neutral', 'Belum ada bukti pembelian.', 'Unggah bukti setelah membeli barang. Bukti tampil ke customer di tracking.')}
      </section>
    </div>

    <div class="stack">
      <section class="card">
        <h2 class="card-title">Receipt dan resi</h2>
        ${kvList([
          ['Receipt', `<span class="mono">${sample.order.receipt}</span>`],
          ['Resi', `<span class="mono">${sample.order.resi}</span>`],
          ['Aksi', '<a href="receipt-sample.png" download>Unduh receipt (PNG)</a>'],
        ])}
      </section>
      <section class="card">
        <h2 class="card-title">Assignment</h2>
        ${kvList([
          ['Pelaksana', sample.rejastiper.name],
          ['Sumber', 'MANUAL_ASSIGN'],
          ['Status', 'ACTIVE'],
        ])}
      </section>
      <section class="card">
        <h2 class="card-title">Timeline status</h2>
        ${timelineReady()}
      </section>
    </div>
  </div>
  `,
});

const rejastiperOrderUpload = boShell({
  role: 'rejastiper',
  current: 'orders',
  body: `
  ${breadcrumb('rejastiper-orders.html', 'Kembali ke Order Saya')}
  ${pageHeader('Detail Order', 'Order sedang Anda kerjakan')}
  ${summaryHeader('Diproses', 'Dibuat 30 Des 2026, 14.05 WIB')}

  <div class="detail-grid">
    <div class="stack">
      <section class="card">
        <h2 class="card-title">Item order</h2>
        ${orderItemsTable()}
        <hr class="divider">
        ${summaryBox()}
      </section>
      ${customerCard()}

      <section class="card" aria-labelledby="rejastiper-upload-title">
        <h2 class="card-title" id="rejastiper-upload-title">Unggah bukti pembelian</h2>
        ${callout('warning', 'Unggah bukti untuk order ini saja.', 'Bukti tampil di tracking customer dengan peringatan privasi. Jangan sertakan data customer lain.', 'shield')}
        <form class="form-grid mt-3" action="#" method="post">
          <div class="field field-full">
            <span class="label">File bukti</span>
            <label class="upload-box" for="rejastiper-proof-file">
              ${icon('camera', 24)}
              <strong>Ambil foto atau pilih gambar</strong>
              <span class="small muted">JPG, PNG, WebP, atau PDF, maks 5 MB</span>
              <input class="sr-only" id="rejastiper-proof-file" type="file" accept="image/*,application/pdf">
            </label>
          </div>
          <button class="btn primary block field-full" type="button">${icon('upload', 18)}<span>Unggah Bukti Pembelian</span></button>
        </form>
        <p class="page-note mt-3" style="margin-bottom:0">Status berubah menjadi Bukti Pembelian Diunggah setelah upload berhasil. Admin Jastiper yang menandai Selesai.</p>
      </section>
    </div>

    <div class="stack">
      <section class="card">
        <h2 class="card-title">Receipt dan resi</h2>
        ${kvList([
          ['Receipt', `<span class="mono">${sample.order.receipt}</span>`],
          ['Resi', `<span class="mono">${sample.order.resi}</span>`],
        ])}
        <a class="btn secondary block mt-3" href="receipt-sample.png" download>${icon('download', 18)}<span>Unduh receipt (PNG)</span></a>
      </section>
      <section class="card">
        <h2 class="card-title">Assignment</h2>
        ${kvList([
          ['Pelaksana', sample.rejastiper.name],
          ['Sumber', 'POOL_CLAIM'],
          ['Status', 'ACTIVE'],
        ])}
      </section>
      <section class="card">
        <h2 class="card-title">Timeline status</h2>
        ${timeline([
          { time: '30 Des 2026, 14.05', title: 'Order dibuat', state: 'done' },
          { time: '30 Des 2026, 14.18', title: 'Pembayaran diverifikasi', state: 'done' },
          { time: '30 Des 2026, 14.25', title: 'Siap diproses', state: 'done' },
          { time: '30 Des 2026, 14.32', title: 'Diklaim dari pool', note: 'Pelaksana: Dimas Anggara, sumber POOL_CLAIM.', state: 'done' },
          { time: '30 Des 2026, 14.35', title: 'Diproses', state: 'current' },
        ])}
      </section>
    </div>
  </div>
  `,
});

const rejastiperOrderCompleted = boShell({
  role: 'rejastiper',
  current: 'orders',
  body: `
  ${breadcrumb('rejastiper-orders.html', 'Kembali ke Order Saya')}
  ${pageHeader('Detail Order', 'Order selesai, hanya lihat')}
  ${summaryHeader('Selesai', 'Selesai 30 Des 2026, 15.20 WIB')}

  <div class="detail-grid">
    <div class="stack">
      <section class="card">
        <h2 class="card-title">Item order</h2>
        ${orderItemsTable()}
        <hr class="divider">
        ${summaryBox()}
      </section>
      ${customerCard()}
      <section class="card">
        <h2 class="card-title">Bukti pembelian</h2>
        <div class="proof-grid">
          <div class="proof">[Placeholder bukti 1: struk Toko]</div>
          <div class="proof">[Placeholder bukti 2: struk Toko]</div>
        </div>
        ${callout('warning', 'Privasi', 'Bukti pembelian tampil di tracking customer. Hanya bukti untuk order ini yang ditampilkan.', 'shield')}
      </section>
      <section class="card">
        <h2 class="card-title">Aksi order</h2>
        ${callout('success', 'Order selesai.', 'Status terminal tidak bisa diubah lagi di MVP. Anda hanya dapat melihat detail dan bukti.', 'check')}
      </section>
    </div>

    <div class="stack">
      <section class="card">
        <h2 class="card-title">Receipt dan resi</h2>
        ${kvList([
          ['Receipt', `<span class="mono">${sample.order.receipt}</span>`],
          ['Resi', `<span class="mono">${sample.order.resi}</span>`],
        ])}
        <a class="btn secondary block mt-3" href="receipt-sample.png" download>${icon('download', 18)}<span>Unduh receipt (PNG)</span></a>
      </section>
      <section class="card">
        <h2 class="card-title">Assignment</h2>
        ${kvList([
          ['Pelaksana', sample.rejastiper.name],
          ['Sumber', 'POOL_CLAIM'],
          ['Status', 'COMPLETED'],
        ])}
      </section>
      <section class="card">
        <h2 class="card-title">Timeline status</h2>
        ${timeline([
          { time: '30 Des 2026, 14.05', title: 'Order dibuat', state: 'done' },
          { time: '30 Des 2026, 14.18', title: 'Pembayaran diverifikasi', state: 'done' },
          { time: '30 Des 2026, 14.25', title: 'Siap diproses', state: 'done' },
          { time: '30 Des 2026, 14.32', title: 'Diklaim dari pool', note: 'Pelaksana: Dimas Anggara, sumber POOL_CLAIM.', state: 'done' },
          { time: '30 Des 2026, 14.35', title: 'Diproses', state: 'done' },
          { time: '30 Des 2026, 15.02', title: 'Bukti pembelian diunggah', state: 'done' },
          { time: '30 Des 2026, 15.20', title: 'Selesai', note: 'Dikonfirmasi Admin Jastiper.', state: 'current' },
        ])}
      </section>
    </div>
  </div>
  `,
});

export const backofficePages = [
  {
    file: 'admin-dashboard.html',
    html: pageDoc({
      title: 'Admin Jastiper · Dasbor',
      route: 'https://admin.jastip.example/admin/dashboard',
      role: 'Admin Jastiper',
      body: adminDashboard,
    }),
  },
  {
    file: 'admin-orders.html',
    html: pageDoc({
      title: 'Admin Jastiper · Daftar order',
      route: 'https://admin.jastip.example/admin/orders',
      role: 'Admin Jastiper',
      body: adminOrders,
    }),
  },
  {
    file: 'admin-order-waiting.html',
    html: pageDoc({
      title: 'Admin Jastiper · Detail order menunggu pembayaran',
      route: 'https://admin.jastip.example/admin/orders/[id] · WAITING_PAYMENT',
      role: 'Admin Jastiper',
      body: adminOrderWaiting,
    }),
  },
  {
    file: 'admin-order-fulfillment.html',
    html: pageDoc({
      title: 'Admin Jastiper · Detail order siap diproses',
      route: 'https://admin.jastip.example/admin/orders/[id] · READY_TO_PROCESS',
      role: 'Admin Jastiper',
      body: adminOrderFulfillment,
    }),
  },
  {
    file: 'admin-order-progress.html',
    html: pageDoc({
      title: 'Admin Jastiper · Detail order diproses',
      route: 'https://admin.jastip.example/admin/orders/[id] · IN_PROCESS',
      role: 'Admin Jastiper',
      body: adminOrderProgress,
    }),
  },
  {
    file: 'admin-order-proof.html',
    html: pageDoc({
      title: 'Admin Jastiper · Detail order bukti pembelian diunggah',
      route: 'https://admin.jastip.example/admin/orders/[id] · PURCHASE_PROOF_UPLOADED',
      role: 'Admin Jastiper',
      body: adminOrderProof,
    }),
  },
  {
    file: 'admin-dialogs.html',
    html: pageDoc({
      title: 'Admin Jastiper · Dialog aksi',
      route: 'State dialog: verify, reject, fail, assign, complete',
      role: 'Admin Jastiper',
      body: adminDialogs,
    }),
  },
  {
    file: 'admin-menus.html',
    html: pageDoc({
      title: 'Admin Jastiper · Etalase tenant',
      route: 'https://admin.jastip.example/admin/menus',
      role: 'Admin Jastiper',
      body: adminMenusEtalase,
    }),
  },
  {
    file: 'admin-menus-global.html',
    html: pageDoc({
      title: 'Admin Jastiper · Katalog global',
      route: 'https://admin.jastip.example/admin/menus · tab Katalog Global',
      role: 'Admin Jastiper',
      body: adminMenusGlobal,
    }),
  },
  {
    file: 'admin-menus-custom.html',
    html: pageDoc({
      title: 'Admin Jastiper · Menu custom',
      route: 'https://admin.jastip.example/admin/menus · tab Menu Custom',
      role: 'Admin Jastiper',
      body: adminMenusCustom,
    }),
  },
  {
    file: 'admin-rejastipers.html',
    html: pageDoc({
      title: 'Admin Jastiper · Kelola Re-Jastiper',
      route: 'https://admin.jastip.example/admin/rejastipers',
      role: 'Admin Jastiper',
      body: adminRejastipers,
    }),
  },
  {
    file: 'admin-qris.html',
    html: pageDoc({
      title: 'Admin Jastiper · QRIS',
      route: 'https://admin.jastip.example/admin/qris',
      role: 'Admin Jastiper',
      body: adminQris,
    }),
  },
  {
    file: 'admin-settings.html',
    html: pageDoc({
      title: 'Admin Jastiper · Pengaturan',
      route: 'https://admin.jastip.example/admin/settings',
      role: 'Admin Jastiper',
      body: adminSettings,
    }),
  },
  {
    file: 'admin-reports.html',
    html: pageDoc({
      title: 'Admin Jastiper · Laporan (asumsi)',
      route: 'https://admin.jastip.example/admin/reports · asumsi desain',
      role: 'Admin Jastiper',
      body: adminReports,
    }),
  },
  {
    file: 'rejastiper-dashboard.html',
    html: pageDoc({
      title: 'Re-Jastiper · Dasbor',
      route: 'https://admin.jastip.example/rejastiper/dashboard',
      role: 'Re-Jastiper',
      body: rejastiperDashboard,
    }),
  },
  {
    file: 'rejastiper-pool.html',
    html: pageDoc({
      title: 'Re-Jastiper · Pool order',
      route: 'https://admin.jastip.example/rejastiper/pool',
      role: 'Re-Jastiper',
      body: rejastiperPool,
    }),
  },
  {
    file: 'rejastiper-orders.html',
    html: pageDoc({
      title: 'Re-Jastiper · Order saya',
      route: 'https://admin.jastip.example/rejastiper/orders',
      role: 'Re-Jastiper',
      body: rejastiperOrders,
    }),
  },
  {
    file: 'rejastiper-order-detail.html',
    html: pageDoc({
      title: 'Re-Jastiper · Detail order siap diproses',
      route: 'https://admin.jastip.example/rejastiper/orders/[id] · READY_TO_PROCESS',
      role: 'Re-Jastiper',
      body: rejastiperOrderDetail,
    }),
  },
  {
    file: 'rejastiper-order-upload.html',
    html: pageDoc({
      title: 'Re-Jastiper · Detail order diproses',
      route: 'https://admin.jastip.example/rejastiper/orders/[id] · IN_PROCESS',
      role: 'Re-Jastiper',
      body: rejastiperOrderUpload,
    }),
  },
  {
    file: 'rejastiper-order-completed.html',
    html: pageDoc({
      title: 'Re-Jastiper · Detail order selesai',
      route: 'https://admin.jastip.example/rejastiper/orders/[id] · COMPLETED',
      role: 'Re-Jastiper',
      body: rejastiperOrderCompleted,
    }),
  },
];
