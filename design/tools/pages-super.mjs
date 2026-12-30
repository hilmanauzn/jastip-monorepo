import {
  boShell,
  callout,
  dataTable,
  icon,
  kvList,
  money,
  options,
  pageDoc,
  sample,
  statusBadge,
  summaryBox,
  orderItemsTable,
  timeline,
  STATUS,
} from './lib.mjs';

const header = (title, subtitle, actions = '') => `<div class="page-head">
  <div><h1>${title}</h1><p>${subtitle}</p></div>
  ${actions ? `<div class="page-actions">${actions}</div>` : ''}
</div>`;

const crumb = (href, label) => `<a class="breadcrumb" href="${href}">${icon('left', 16)}<span>${label}</span></a>`;

const tenantBadge = (status) => {
  if (status === 'ACTIVE') return `<span class="status completed">${icon('check', 14)}<span>ACTIVE</span></span>`;
  if (status === 'SUSPENDED') return `<span class="status failed">${icon('alert', 14)}<span>SUSPENDED</span></span>`;
  return `<span class="status waiting">${icon('clock', 14)}<span>ONBOARDING</span></span>`;
};

const readOnlyBanner = () =>
  callout(
    'warning',
    'Mode baca saja.',
    'Semua aksi order (verifikasi pembayaran, ubah status, assign) dilakukan Admin Jastiper tenant. Super Admin tidak mengelola QRIS tenant.',
    'eye',
  );

const superDashboard = boShell({
  role: 'super',
  current: 'dashboard',
  body: `
  ${header('Dasbor Platform', `Ringkasan lintas tenant · ${sample.dates.today}`, `<a class="btn secondary" href="super-admin-monitoring.html">${icon('report', 18)}<span>Monitoring</span></a>`)}
  <div class="mini-grid four">
    <div class="mini-stat"><span>Tenant aktif</span><strong>12</strong></div>
    <div class="mini-stat"><span>Tenant suspended</span><strong>1</strong></div>
    <div class="mini-stat"><span>Toko global</span><strong>8</strong></div>
    <div class="mini-stat"><span>Menu global</span><strong>64</strong></div>
  </div>

  <div class="detail-grid mt-4">
    <section class="card">
      <div class="between mb-3">
        <h2 class="card-title" style="margin:0">Order lintas tenant per status</h2>
        <a class="small" style="color:var(--accent-ink);font-weight:700" href="super-admin-monitoring.html">Buka monitoring</a>
      </div>
      <div class="queue">
        ${Object.entries(STATUS)
          .map(([code, status], index) => {
            const counts = { WAITING_PAYMENT: 4, PAYMENT_VERIFIED: 2, READY_TO_PROCESS: 3, IN_PROCESS: 2, PURCHASE_PROOF_UPLOADED: 1, COMPLETED: 18, FAILED_EXPIRED: 1 };
            return `<a class="queue-item" href="super-admin-monitoring.html">
              <span><span class="q-label">${status.label}</span><span class="q-note">Kode ${code}</span></span>
              <span class="q-count${index === 0 ? ' warning' : ''}">${counts[code]}</span>
            </a>`;
          })
          .join('')}
      </div>
      <p class="page-note mt-3" style="margin-bottom:0">Angka data contoh. Super Admin hanya membaca; tidak ada aksi ubah status.</p>
    </section>

    <div class="stack">
      <section class="card">
        <h2 class="card-title">Tenant terbaru</h2>
        <div class="stack tight">
          <a class="tenant-option" href="super-admin-tenant-detail.html">
            <div class="grow"><strong>Dapur Jajan Bandung</strong><span>dapurjajan.jastip.example · Admin: Nadia Puspita</span></div>
            ${tenantBadge('ACTIVE')}
          </a>
          <a class="tenant-option" href="super-admin-tenant-detail.html">
            <div class="grow"><strong>Jastip Kampus Dago</strong><span>jastipdago.jastip.example · ONBOARDING</span></div>
            ${tenantBadge('ONBOARDING')}
          </a>
          <a class="tenant-option" href="super-admin-tenant-detail.html">
            <div class="grow"><strong>Jajan Lembang</strong><span>jajanlembang.jastip.example · SUSPENDED</span></div>
            ${tenantBadge('SUSPENDED')}
          </a>
        </div>
        <a class="btn secondary block mt-3" href="super-admin-tenants.html">Semua tenant</a>
      </section>
      <section class="card">
        <h2 class="card-title">Pintasan katalog</h2>
        <div class="stack tight">
          <a class="btn secondary block" href="super-admin-stores.html">${icon('store', 18)}<span>Toko global (8)</span></a>
          <a class="btn secondary block" href="super-admin-catalog.html">${icon('menu', 18)}<span>Menu global (64)</span></a>
          <a class="btn secondary block" href="super-admin-users.html">${icon('users', 18)}<span>Akun staff</span></a>
        </div>
      </section>
    </div>
  </div>
  `,
});

const superTenants = boShell({
  role: 'super',
  current: 'tenants',
  body: `
  ${header('Tenant', 'Buat tenant, atur domain platform, aktifkan atau suspend', `<a class="btn primary" href="#create-tenant">${icon('plus', 18)}<span>Buat Tenant</span></a>`)}
  <section class="card">
    ${dataTable(
      ['Tenant', 'Subdomain', 'Status', 'Admin Jastiper', 'Order', 'QRIS aktif', 'Aksi'],
      [
        [
          '<a href="super-admin-tenant-detail.html"><strong>Dapur Jajan Bandung</strong></a>',
          '<span class="mono">dapurjajan.jastip.example</span>',
          tenantBadge('ACTIVE'),
          'Nadia Puspita',
          '23',
          'QRIS Utama',
          '<a class="btn secondary sm" href="super-admin-tenant-detail.html">Detail</a> <button class="btn ghost sm" type="button">Suspend</button>',
        ],
        [
          '<a href="super-admin-tenant-detail.html"><strong>Jastip Kampus Dago</strong></a>',
          '<span class="mono">jastipdago.jastip.example</span>',
          tenantBadge('ONBOARDING'),
          'Belum ada',
          '0',
          'Belum ada',
          '<a class="btn secondary sm" href="super-admin-tenant-detail.html">Detail</a> <button class="btn ghost sm" type="button">Aktifkan</button>',
        ],
        [
          '<a href="super-admin-tenant-detail.html"><strong>Jajan Lembang</strong></a>',
          '<span class="mono">jajanlembang.jastip.example</span>',
          tenantBadge('SUSPENDED'),
          'Rina Kurnia',
          '7',
          'QRIS Lembang',
          '<a class="btn secondary sm" href="super-admin-tenant-detail.html">Detail</a> <button class="btn ghost sm" type="button">Aktifkan</button>',
        ],
      ],
      { numeric: [4] },
    )}
  </section>

  <section class="card mt-4" id="create-tenant" aria-labelledby="create-tenant-title">
    <h2 class="card-title" id="create-tenant-title">Buat Tenant</h2>
    <form class="form-grid two" action="#" method="post">
      <div class="field">
        <label class="label" for="tenant-name">Nama tenant</label>
        <input class="input" id="tenant-name" placeholder="Nama brand storefront" required>
      </div>
      <div class="field">
        <label class="label" for="tenant-slug">Slug</label>
        <input class="input" id="tenant-slug" placeholder="huruf-kecil-atau-angka">
        <span class="helper">Subdomain: slug.jastip.example. Slug terlarang: www, admin, api, app, dashboard, auth, login, register, track, status, help, support.</span>
      </div>
      <div class="field field-full">
        <label class="label" for="tenant-description">Deskripsi</label>
        <textarea class="textarea" id="tenant-description" placeholder="Deskripsi singkat storefront"></textarea>
      </div>
      ${callout('info', 'Setelah dibuat.', 'Sistem membuat domain PLATFORM_SUBDOMAIN utama dan status tenant dapat diaktifkan. Admin Jastiper ditambahkan lewat detail tenant.')}
      <div class="row wrap field-full">
        <button class="btn primary" type="button">Buat Tenant</button>
        <a class="btn secondary" href="super-admin-tenants.html">Batal</a>
      </div>
    </form>
  </section>
  `,
});

const superTenantDetail = boShell({
  role: 'super',
  current: 'tenants',
  body: `
  ${crumb('super-admin-tenants.html', 'Kembali ke daftar tenant')}
  ${header('Dapur Jajan Bandung', 'Detail tenant · dapurjajan.jastip.example · ACTIVE', `<button class="btn outline-danger" type="button">${icon('alert', 18)}<span>Suspend Tenant</span></button>`)}
  <nav class="tabs" aria-label="Bagian detail tenant">
    <a class="tab is-active" href="#profil">Profil</a>
    <a class="tab" href="#domain">Domain</a>
    <a class="tab" href="#anggota">Anggota</a>
    <a class="tab" href="#qris">QRIS</a>
    <a class="tab" href="#monitoring">Monitoring</a>
  </nav>

  <div class="detail-grid">
    <div class="stack">
      <section class="card" id="profil">
        <h2 class="card-title">Profil tenant</h2>
        <form class="form-grid" action="#" method="post">
          <div class="field">
            <label class="label" for="tenant-detail-name">Nama</label>
            <input class="input" id="tenant-detail-name" value="${sample.tenant.name}">
          </div>
          <div class="field">
            <label class="label" for="tenant-detail-slug">Slug</label>
            <input class="input mono" id="tenant-detail-slug" value="${sample.tenant.slug}">
            <span class="helper">Perubahan slug memperbarui domain platform dalam transaksi yang sama.</span>
          </div>
          <div class="field">
            <label class="label" for="tenant-detail-description">Deskripsi</label>
            <textarea class="textarea" id="tenant-detail-description">Jastip jajan viral Bandung. Dibelikan langsung, dipantau sampai selesai.</textarea>
          </div>
          <div class="row wrap">
            <button class="btn primary" type="button">Simpan Perubahan</button>
            <button class="btn secondary" type="button">Aktifkan</button>
          </div>
        </form>
        <p class="page-note mt-3" style="margin-bottom:0">Super Admin tidak bisa memverifikasi pembayaran, mengubah status order, atau mengelola QRIS tenant.</p>
      </section>

      <section class="card" id="domain">
        <div class="between wrap mb-3">
          <h2 class="card-title" style="margin:0">Domain</h2>
          <a class="btn secondary sm" href="super-admin-domains.html">Semua domain</a>
        </div>
        ${dataTable(
          ['Hostname', 'Tipe', 'Domain utama', 'Status'],
          [
            [`<span class="mono">dapurjajan.jastip.example</span>`, 'PLATFORM_SUBDOMAIN', 'Ya', tenantBadge('ACTIVE')],
            ['<span class="mono">custom.example</span>', 'CUSTOM', 'Tidak', tenantBadge('ONBOARDING')],
          ],
        )}
        <p class="page-note mt-3" style="margin-bottom:0">Custom domain penuh belum tersedia di MVP. Untuk saat ini hanya platform subdomain yang aktif.</p>
      </section>

      <section class="card" id="anggota">
        <div class="between wrap mb-3">
          <h2 class="card-title" style="margin:0">Admin Jastiper dan anggota</h2>
          <button class="btn primary sm" type="button">${icon('plus', 16)}<span>Tambah Membership</span></button>
        </div>
        ${dataTable(
          ['Nama', 'Email', 'Role', 'Status', 'Aksi'],
          [
            ['Nadia Puspita', 'nadia@dapurjajan.example', 'ADMIN_JASTIPER', tenantBadge('ACTIVE'), '<button class="btn ghost sm" type="button">Ubah status</button>'],
            ['Dimas Anggara', 'dimas@contoh.id', 'RE_JASTIPER', tenantBadge('ACTIVE'), '<button class="btn ghost sm" type="button">Ubah status</button>'],
            ['Tika Lestari', 'tika@contoh.id', 'RE_JASTIPER', tenantBadge('ACTIVE'), '<button class="btn ghost sm" type="button">Ubah status</button>'],
          ],
        )}
        <hr class="divider">
        <div class="grid cols-2">
          <div class="field">
            <label class="label" for="membership-user">Akun staff</label>
            <select class="select" id="membership-user">${options(['Pilih akun staff', 'Tika Lestari (tika@contoh.id)', 'Bima Saputra (bima@contoh.id)'], 'Pilih akun staff')}</select>
          </div>
          <div class="field">
            <label class="label" for="membership-role">Role</label>
            <select class="select" id="membership-role">${options(['RE_JASTIPER', 'ADMIN_JASTIPER'], 'RE_JASTIPER')}</select>
          </div>
        </div>
        ${callout('info', 'Aturan MVP.', 'Satu tenant hanya boleh punya satu Admin Jastiper aktif. User RE_JASTIPER boleh menjadi anggota beberapa tenant. Mencabut membership ditolak bila masih ada assignment aktif.')}
      </section>
    </div>

    <div class="stack">
      <section class="card" id="qris">
        <h2 class="card-title">QRIS tenant (metadata)</h2>
        ${kvList([
          ['QRIS aktif', 'QRIS Utama'],
          ['Merchant', sample.qris.merchant],
          ['Aktif sejak', sample.qris.activeSince],
          ['Pengelolaan', 'Dilakukan Admin Jastiper'],
        ])}
        <p class="page-note mt-2" style="margin-bottom:0">Bukan area kelola QRIS. Super Admin hanya melihat status.</p>
      </section>

      <section class="card" id="monitoring">
        <h2 class="card-title">Monitoring order tenant</h2>
        ${kvList([
          ['Total order', '23'],
          ['Selesai', '18'],
          ['Menunggu pembayaran', '4'],
          ['Gagal/Kadaluarsa', '1'],
        ])}
        <a class="btn secondary block mt-3" href="super-admin-monitoring.html">Buka monitoring lintas tenant</a>
        <p class="page-note mt-2" style="margin-bottom:0">Read-only. Tidak ada aksi order di sini.</p>
      </section>
    </div>
  </div>
  `,
});

const superDomains = boShell({
  role: 'super',
  current: 'domains',
  body: `
  ${header('Domain', 'Semua domain platform tenant')}
  ${callout('warning', 'Custom domain penuh belum tersedia di MVP.', 'Tabel domains sudah siap untuk custom domain dan verifikasi DNS nanti (SA-11). Saat ini hanya subdomain platform yang ACTIVE.')}
  <section class="card mt-4">
    ${dataTable(
      ['Hostname', 'Tenant', 'Tipe', 'Domain utama', 'Status'],
      [
        ['<span class="mono">dapurjajan.jastip.example</span>', 'Dapur Jajan Bandung', 'PLATFORM_SUBDOMAIN', 'Ya', tenantBadge('ACTIVE')],
        ['<span class="mono">jastipdago.jastip.example</span>', 'Jastip Kampus Dago', 'PLATFORM_SUBDOMAIN', 'Ya', tenantBadge('ONBOARDING')],
        ['<span class="mono">jajanlembang.jastip.example</span>', 'Jajan Lembang', 'PLATFORM_SUBDOMAIN', 'Ya', tenantBadge('ACTIVE')],
        ['<span class="mono">custom.contoh.id</span>', 'Dapur Jajan Bandung', 'CUSTOM', 'Tidak', `<span class="status process">${icon('clock', 14)}<span>Belum aktif di MVP</span></span>`],
      ],
    )}
    <p class="page-note mt-3" style="margin-bottom:0">Validasi hostname unik saat fitur custom domain diaktifkan.</p>
  </section>
  `,
});

const superStores = boShell({
  role: 'super',
  current: 'stores',
  body: `
  ${header('Toko Global', 'Merchant sumber menu katalog global', `<a class="btn primary" href="#create-store">${icon('plus', 18)}<span>Tambah Toko</span></a>`)}
  ${callout('info', 'Toko tidak punya QRIS dan tidak mengelola order.', 'Menonaktifkan Toko menyembunyikan menu global terkait dari storefront. Order lama memakai snapshot nama Toko.')}
  <section class="card mt-4">
    ${dataTable(
      ['Toko', 'Slug', 'Alamat', 'Menu global', 'Status', 'Aksi'],
      [
        ['<strong>Seblak Bu Rini</strong><br><span class="small muted">Jajan pedas Bandung.</span>', '<span class="mono">seblak-bu-rini</span>', 'Jl. Buah Batu, Bandung', '4', tenantBadge('ACTIVE'), '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Nonaktifkan</button>'],
        ['<strong>Batagor Riri</strong><br><span class="small muted">Batagor dan siomay.</span>', '<span class="mono">batagor-riri</span>', 'Jl. Peta, Bandung', '5', tenantBadge('ACTIVE'), '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Nonaktifkan</button>'],
        ['<strong>Kwotie Pangsit</strong><br><span class="small muted">Kwotie ayam.</span>', '<span class="mono">kwotie-pangsit</span>', 'Jl. Dago, Bandung', '3', tenantBadge('SUSPENDED'), '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Aktifkan</button>'],
      ],
      { numeric: [3] },
    )}
  </section>

  <section class="card mt-4" id="create-store" aria-labelledby="create-store-title">
    <h2 class="card-title" id="create-store-title">Tambah / Ubah Toko</h2>
    <form class="form-grid two" action="#" method="post">
      <div class="field">
        <label class="label" for="store-name">Nama Toko</label>
        <input class="input" id="store-name" placeholder="Nama Toko global" required>
      </div>
      <div class="field">
        <label class="label" for="store-slug">Slug</label>
        <input class="input" id="store-slug" placeholder="slug-toko" required>
      </div>
      <div class="field field-full">
        <label class="label" for="store-description">Deskripsi</label>
        <textarea class="textarea" id="store-description" placeholder="Deskripsi Toko"></textarea>
      </div>
      <div class="field">
        <label class="label" for="store-address">Alamat</label>
        <input class="input" id="store-address" placeholder="Alamat Toko">
      </div>
      <div class="field">
        <label class="label" for="store-image">Gambar (URL)</label>
        <input class="input" id="store-image" type="url" placeholder="https://...">
      </div>
      <div class="row wrap field-full">
        <button class="btn primary" type="button">Simpan Toko</button>
        <a class="btn secondary" href="super-admin-stores.html">Batal</a>
      </div>
    </form>
  </section>
  `,
});

const superCatalog = boShell({
  role: 'super',
  current: 'catalog',
  body: `
  ${header('Menu Global', 'Katalog menu sumber untuk semua tenant', `<a class="btn primary" href="#create-menu">${icon('plus', 18)}<span>Tambah Menu Global</span></a>`)}
  ${callout('info', 'Harga katalog, bukan harga jual tenant.', 'Tenant menambah margin lewat fee jastip per unit. Perubahan harga global hanya berlaku untuk order baru; order lama memakai snapshot.')}
  <div class="toolbar mt-4">
    <div class="field grow">
      <label class="label" for="catalog-global-search">Cari menu global</label>
      <input class="input" id="catalog-global-search" type="search" placeholder="Nama menu">
    </div>
    <div class="field compact">
      <label class="label" for="catalog-global-store">Toko</label>
      <select class="select" id="catalog-global-store">${options(['Semua Toko', 'Seblak Bu Rini', 'Batagor Riri', 'Kwotie Pangsit'], 'Semua Toko')}</select>
    </div>
    <div class="field compact">
      <label class="label" for="catalog-global-category">Kategori</label>
      <select class="select" id="catalog-global-category">${options(['Semua kategori', 'Jajan', 'Minuman', 'Oleh-oleh'], 'Semua kategori')}</select>
    </div>
    <div class="field compact">
      <label class="label" for="catalog-global-status">Status</label>
      <select class="select" id="catalog-global-status">${options(['Semua status', 'Aktif', 'Nonaktif'], 'Semua status')}</select>
    </div>
    <button class="btn primary" type="button">${icon('filter', 18)}<span>Terapkan</span></button>
  </div>
  <section class="card">
    ${dataTable(
      ['Menu', 'Toko', 'Kategori', 'Harga katalog', 'Status', 'Aksi'],
      [
        ['<strong>Seblak Jeletot</strong><br><span class="small muted">Kuah pedas level 3, kerupuk, telur, ceker.</span>', 'Seblak Bu Rini', 'Jajan', money(20000), tenantBadge('ACTIVE'), '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Nonaktifkan</button>'],
        ['<strong>Batagor Riri Komplit</strong><br><span class="small muted">Batagor dan siomay rebus.</span>', 'Batagor Riri', 'Jajan', money(25000), tenantBadge('ACTIVE'), '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Nonaktifkan</button>'],
        ['<strong>Kwotie Pangsit</strong><br><span class="small muted">Kwotie ayam dengan pangsit goreng.</span>', 'Kwotie Pangsit', 'Jajan', money(22000), tenantBadge('ACTIVE'), '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Nonaktifkan</button>'],
        ['<strong>Es Cincau Hijau</strong><br><span class="small muted">Cincau hijau, sirup gula, susu.</span>', 'Seblak Bu Rini', 'Minuman', money(12000), tenantBadge('ACTIVE'), '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Nonaktifkan</button>'],
        ['<strong>Es Doger Lama</strong>', 'Kwotie Pangsit', 'Minuman', money(15000), tenantBadge('SUSPENDED'), '<button class="btn ghost sm" type="button">Ubah</button> <button class="btn ghost sm" type="button">Aktifkan</button>'],
      ],
      { numeric: [3] },
    )}
  </section>

  <section class="card mt-4" id="create-menu" aria-labelledby="create-menu-title">
    <h2 class="card-title" id="create-menu-title">Tambah Menu Global</h2>
    <form class="form-grid two" action="#" method="post">
      <div class="field">
        <label class="label" for="global-store">Toko (wajib)</label>
        <select class="select" id="global-store">${options(['Pilih Toko', 'Seblak Bu Rini', 'Batagor Riri', 'Kwotie Pangsit'], 'Pilih Toko')}</select>
      </div>
      <div class="field">
        <label class="label" for="global-name">Nama menu</label>
        <input class="input" id="global-name" placeholder="Nama menu global" required>
      </div>
      <div class="field field-full">
        <label class="label" for="global-description">Deskripsi</label>
        <textarea class="textarea" id="global-description" placeholder="Deskripsi menu"></textarea>
      </div>
      <div class="field">
        <label class="label" for="global-category">Kategori</label>
        <input class="input" id="global-category" placeholder="Contoh: Jajan">
      </div>
      <div class="field">
        <label class="label" for="global-price">Harga katalog</label>
        <input class="input" id="global-price" type="number" min="0" inputmode="numeric" placeholder="0">
      </div>
      <div class="field">
        <label class="label" for="global-image">Gambar (URL)</label>
        <input class="input" id="global-image" type="url" placeholder="https://...">
      </div>
      <div class="field">
        <span class="label">Status</span>
        <button class="switch is-on" type="button" role="switch" aria-checked="true"><span class="switch-track"></span><span class="small">Aktif</span></button>
      </div>
      <div class="row wrap field-full">
        <button class="btn primary" type="button">Simpan Menu Global</button>
        <a class="btn secondary" href="super-admin-catalog.html">Batal</a>
      </div>
    </form>
  </section>
  `,
});

const superUsers = boShell({
  role: 'super',
  current: 'users',
  body: `
  ${header('Pengguna', 'Akun staff platform dan membership tenant', `<a class="btn primary" href="#create-user">${icon('plus', 18)}<span>Buat Akun Staff</span></a>`)}
  <section class="card">
    ${dataTable(
      ['Nama', 'Email', 'Platform role', 'Status', 'Membership', 'Aksi'],
      [
        ['Admin Platform', 'admin@platform.example', 'SUPER_ADMIN', tenantBadge('ACTIVE'), '0', '<button class="btn ghost sm" type="button">Ubah status</button>'],
        ['Nadia Puspita', 'nadia@dapurjajan.example', 'MEMBER', tenantBadge('ACTIVE'), '1 (Admin Jastiper)', '<a class="btn ghost sm" href="super-admin-tenant-detail.html">Kelola membership</a>'],
        ['Dimas Anggara', 'dimas@contoh.id', 'MEMBER', tenantBadge('ACTIVE'), '2 (Re-Jastiper)', '<a class="btn ghost sm" href="super-admin-tenant-detail.html">Kelola membership</a>'],
        ['Tika Lestari', 'tika@contoh.id', 'MEMBER', tenantBadge('ACTIVE'), '1 (Re-Jastiper)', '<a class="btn ghost sm" href="super-admin-tenant-detail.html">Kelola membership</a>'],
        ['Bima Saputra', 'bima@contoh.id', 'MEMBER', tenantBadge('SUSPENDED'), '1 (Re-Jastiper)', '<button class="btn ghost sm" type="button">Aktifkan</button>'],
      ],
    )}
    <p class="page-note mt-3" style="margin-bottom:0">Password hash tidak pernah ditampilkan atau dikirim di response.</p>
  </section>

  <section class="card mt-4" id="create-user" aria-labelledby="create-user-title">
    <h2 class="card-title" id="create-user-title">Buat Akun Staff</h2>
    <form class="form-grid two" action="#" method="post">
      <div class="field">
        <label class="label" for="user-email">Email</label>
        <input class="input" id="user-email" type="email" placeholder="nama@tenant.example" required>
      </div>
      <div class="field">
        <label class="label" for="user-name">Nama</label>
        <input class="input" id="user-name" placeholder="Nama lengkap" required>
      </div>
      <div class="field">
        <label class="label" for="user-phone">Nomor HP</label>
        <input class="input" id="user-phone" inputmode="tel" placeholder="0812-3456-7890">
      </div>
      <div class="field">
        <label class="label" for="user-password">Password awal</label>
        <input class="input" id="user-password" type="password" autocomplete="new-password" placeholder="Password awal" required>
      </div>
      <div class="field">
        <label class="label" for="user-role">Platform role</label>
        <select class="select" id="user-role">${options(['MEMBER', 'SUPER_ADMIN'], 'MEMBER')}</select>
        <span class="helper">Default MEMBER. Untuk akses tenant, tambahkan membership di detail tenant.</span>
      </div>
      <div class="row wrap field-full">
        <button class="btn primary" type="button">Buat Akun</button>
        <a class="btn secondary" href="super-admin-users.html">Batal</a>
      </div>
    </form>
  </section>
  `,
});

const superMonitoring = boShell({
  role: 'super',
  current: 'monitoring',
  body: `
  ${header('Monitoring', 'Order lintas tenant, read-only')}
  ${readOnlyBanner()}
  <div class="toolbar mt-4">
    <div class="field grow">
      <label class="label" for="monitor-search">Cari order</label>
      <input class="input" id="monitor-search" type="search" placeholder="Nomor order, nama customer, nomor HP">
    </div>
    <div class="field compact">
      <label class="label" for="monitor-tenant">Tenant</label>
      <select class="select" id="monitor-tenant">${options(['Semua tenant', 'Dapur Jajan Bandung', 'Jastip Kampus Dago', 'Jajan Lembang'], 'Semua tenant')}</select>
    </div>
    <div class="field compact">
      <label class="label" for="monitor-status">Status</label>
      <select class="select" id="monitor-status">${options(['Semua status', 'Menunggu Pembayaran', 'Pembayaran Diverifikasi', 'Siap Diproses', 'Diproses', 'Bukti Pembelian Diunggah', 'Selesai', 'Gagal/Kadaluarsa'], 'Semua status')}</select>
    </div>
    <div class="field compact">
      <label class="label" for="monitor-from">Dari tanggal</label>
      <input class="input" id="monitor-from" type="date" value="2026-12-01">
    </div>
    <div class="field compact">
      <label class="label" for="monitor-to">Sampai tanggal</label>
      <input class="input" id="monitor-to" type="date" value="2026-12-30">
    </div>
    <button class="btn primary" type="button">${icon('filter', 18)}<span>Terapkan</span></button>
  </div>
  <section class="card">
    ${dataTable(
      ['Order', 'Tenant', 'Status', 'Total', 'Waktu', 'Resi', 'Aksi'],
      [
        ['<span class="mono">ORD-20261230-000124</span>', 'Dapur Jajan Bandung', statusBadge('WAITING_PAYMENT'), money(80000), '30 Des, 14.05', 'Belum terbit', '<a class="btn secondary sm" href="super-admin-monitoring-order.html">Lihat detail</a>'],
        ['<span class="mono">ORD-20261230-000123</span>', 'Dapur Jajan Bandung', statusBadge('PAYMENT_VERIFIED'), money(50000), '30 Des, 13.50', '<span class="mono">JST-20261230-482899</span>', '<a class="btn secondary sm" href="super-admin-monitoring-order.html">Lihat detail</a>'],
        ['<span class="mono">ORD-20261230-000094</span>', 'Jastip Kampus Dago', statusBadge('IN_PROCESS'), money(45000), '30 Des, 12.55', '<span class="mono">JST-20261230-482873</span>', '<a class="btn secondary sm" href="super-admin-monitoring-order.html">Lihat detail</a>'],
        ['<span class="mono">ORD-20261230-000090</span>', 'Jajan Lembang', statusBadge('COMPLETED'), money(100000), '30 Des, 11.10', '<span class="mono">JST-20261230-482850</span>', '<a class="btn secondary sm" href="super-admin-monitoring-order.html">Lihat detail</a>'],
      ],
      { numeric: [3] },
    )}
    <p class="page-note mt-3" style="margin-bottom:0">File bukti bayar dan bukti pembelian tidak ditampilkan di monitoring Super Admin.</p>
  </section>
  `,
});

const superMonitoringOrder = boShell({
  role: 'super',
  current: 'monitoring',
  body: `
  ${crumb('super-admin-monitoring.html', 'Kembali ke monitoring')}
  ${header('Detail Order (Read-only)', `${sample.order.number} · Dapur Jajan Bandung`)}
  ${readOnlyBanner()}

  <div class="detail-grid mt-4">
    <div class="stack">
      <section class="card">
        <div class="between wrap">
          <div>
            <span class="mono">${sample.order.number}</span>
            <h2 class="card-title" style="margin:4px 0 0">Detail order lintas tenant</h2>
          </div>
          ${statusBadge('WAITING_PAYMENT')}
        </div>
        <hr class="divider">
        ${kvList([
          ['Tenant', 'Dapur Jajan Bandung'],
          ['Pelaksana', 'Belum ada'],
          ['Waktu dibuat', '30 Des 2026, 14.05 WIB'],
        ])}
      </section>

      <section class="card">
        <h2 class="card-title">Item order</h2>
        ${orderItemsTable()}
        <hr class="divider">
        ${summaryBox()}
      </section>

      <section class="card">
        <h2 class="card-title">Timeline status</h2>
        ${timeline([
          { time: '30 Des 2026, 14.05', title: 'Order dibuat', state: 'done' },
          { time: '30 Des 2026, 14.12', title: 'Bukti bayar diunggah', note: 'Status payment SUBMITTED (metadata saja).', state: 'current' },
        ])}
      </section>
    </div>

    <div class="stack">
      <section class="card">
        <h2 class="card-title">Status pembayaran (metadata)</h2>
        ${kvList([
          ['Status payment', 'SUBMITTED'],
          ['Nominal', 'Rp80.000'],
          ['Nama pengirim', 'Rani Puspita'],
          ['Bukti bayar', 'Tidak ditampilkan di monitoring'],
          ['Diverifikasi', 'Belum'],
        ])}
      </section>
      <section class="card">
        <h2 class="card-title">Receipt dan resi (metadata)</h2>
        ${kvList([
          ['Receipt', 'Belum terbit'],
          ['Resi', 'Belum terbit'],
          ['Tracking', 'Belum terbit'],
        ])}
      </section>
      <section class="card">
        <h2 class="card-title">Bukti pembelian</h2>
        <p class="small muted" style="margin-bottom:0">Tidak ada file bukti pembelian yang ditampilkan. Super Admin tidak dapat mengubah status atau memverifikasi pembayaran.</p>
      </section>
    </div>
  </div>
  `,
});

export const superPages = [
  {
    file: 'super-admin-dashboard.html',
    html: pageDoc({
      title: 'Super Admin · Dasbor',
      route: 'https://admin.jastip.example/super-admin/dashboard',
      role: 'Super Admin',
      body: superDashboard,
    }),
  },
  {
    file: 'super-admin-tenants.html',
    html: pageDoc({
      title: 'Super Admin · Tenant',
      route: 'https://admin.jastip.example/super-admin/tenants',
      role: 'Super Admin',
      body: superTenants,
    }),
  },
  {
    file: 'super-admin-tenant-detail.html',
    html: pageDoc({
      title: 'Super Admin · Detail tenant',
      route: 'https://admin.jastip.example/super-admin/tenants/[id]',
      role: 'Super Admin',
      body: superTenantDetail,
    }),
  },
  {
    file: 'super-admin-domains.html',
    html: pageDoc({
      title: 'Super Admin · Domain',
      route: 'https://admin.jastip.example/super-admin/domains',
      role: 'Super Admin',
      body: superDomains,
    }),
  },
  {
    file: 'super-admin-stores.html',
    html: pageDoc({
      title: 'Super Admin · Toko global',
      route: 'https://admin.jastip.example/super-admin/stores',
      role: 'Super Admin',
      body: superStores,
    }),
  },
  {
    file: 'super-admin-catalog.html',
    html: pageDoc({
      title: 'Super Admin · Menu global',
      route: 'https://admin.jastip.example/super-admin/catalog',
      role: 'Super Admin',
      body: superCatalog,
    }),
  },
  {
    file: 'super-admin-users.html',
    html: pageDoc({
      title: 'Super Admin · Pengguna',
      route: 'https://admin.jastip.example/super-admin/users',
      role: 'Super Admin',
      body: superUsers,
    }),
  },
  {
    file: 'super-admin-monitoring.html',
    html: pageDoc({
      title: 'Super Admin · Monitoring',
      route: 'https://admin.jastip.example/super-admin/monitoring',
      role: 'Super Admin',
      body: superMonitoring,
    }),
  },
  {
    file: 'super-admin-monitoring-order.html',
    html: pageDoc({
      title: 'Super Admin · Monitoring detail order',
      route: 'https://admin.jastip.example/super-admin/monitoring/orders/[id]',
      role: 'Super Admin',
      body: superMonitoringOrder,
    }),
  },
];
