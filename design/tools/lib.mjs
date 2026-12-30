import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../..', import.meta.url));
export const outDir = join(root, 'design/mockups');

export const sample = {
  tenant: {
    name: 'Dapur Jajan Bandung',
    slug: 'dapurjajan',
    domain: 'dapurjajan.jastip.example',
    adminDomain: 'admin.jastip.example',
    mark: 'DJ',
    fee: 5000,
    phone: '0812-3456-7890',
  },
  admin: { name: 'Nadia Puspita', role: 'Admin Jastiper', email: 'nadia@dapurjajan.example' },
  rejastiper: { name: 'Dimas Anggara', role: 'Re-Jastiper', email: 'dimas@contoh.id' },
  superadmin: { name: 'Admin Platform', role: 'Super Admin', email: 'admin@platform.example' },
  customer: { name: 'Rani Puspita', phone: '0812-3456-7890', phoneIntl: '+6281234567890' },
  order: {
    number: 'ORD-20261230-000124',
    resi: 'JST-20261230-482913',
    receipt: 'RCP-20261230-206417',
    time: '30 Des 2026, 14.05 WIB',
    subtotal: 65000,
    fee: 15000,
    total: 80000,
    items: [
      {
        name: 'Seblak Jeletot',
        store: 'Seblak Bu Rini',
        price: 20000,
        fee: 5000,
        qty: 2,
        note: 'Level 3, tanpa sosis',
      },
      {
        name: 'Batagor Riri Komplit',
        store: 'Batagor Riri',
        price: 25000,
        fee: 5000,
        qty: 1,
        note: '',
      },
    ],
  },
  qris: {
    label: 'QRIS Utama',
    merchant: 'Dapur Jajan Bandung',
    activeSince: '28 Des 2026, 09.00 WIB',
  },
  dates: {
    today: '30 Des 2026',
    now: '14.05 WIB',
  },
};

export const money = (value) => `Rp${value.toLocaleString('id-ID')}`;

const ICONS = {
  dashboard:
    '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  order:
    '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3z"/><path d="M9 8h6M9 12h6"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  users:
    '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 2.5-5 6-5s6 2 6 5"/><path d="M16 5a3 3 0 0 1 0 6M17 15c2.5.3 4 2 4 5"/>',
  qris: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M7 15h4"/>',
  settings:
    '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  report: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  store:
    '<path d="M4 10l1-6h14l1 6"/><path d="M5 10v10h14V10"/><path d="M9 20v-5h6v5"/>',
  globe:
    '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  cart: '<path d="M3 4h2l2.5 11h10L20 7H6"/><circle cx="9" cy="20" r="1"/><circle cx="17" cy="20" r="1"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.5-6 8-6s8 2 8 6"/>',
  chat: '<path d="M4 5h16v11H9l-5 4V5z"/><path d="M8 10h8M8 13h5"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v4h16v-4"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 20h16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  check: '<path d="M5 12l4.5 4.5L19 7"/>',
  alert: '<path d="M12 3l10 18H2L12 3z"/><path d="M12 9v5M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7h.01"/>',
  shield:
    '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M8.5 12l2.5 2.5L16 9"/>',
  left: '<path d="M15 5l-7 7 7 7"/>',
  right: '<path d="M9 5l7 7-7 7"/>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  camera: '<path d="M4 8h4l1.5-2h5L16 8h4v11H4V8z"/><circle cx="12" cy="13" r="4"/>',
  image:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 16l-5-5-7 8"/>',
  box: '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  tag: '<path d="M3 12l9-9h7v7l-9 9-7-7z"/><circle cx="16" cy="8" r="1"/>',
  logout:
    '<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4M8 12h10"/>',
  hamburger: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  location:
    '<path d="M12 21s7-6 7-12a7 7 0 0 0-14 0c0 6 7 12 7 12z"/><circle cx="12" cy="9" r="2.5"/>',
  phone:
    '<path d="M6 3h3l2 5-2 2c1 3 3 5 6 6l2-2 4 2v3c0 1-1 2-2 2C10 21 3 14 3 5c0-1 1-2 3-2z"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/><path d="M10 11v6M14 11v6"/>',
  edit: '<path d="M4 20h4L20 8l-4-4L4 16v4z"/><path d="M14 6l4 4"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.5-5.8"/><path d="M20 4v4h-4"/>',
  file: '<path d="M6 3h8l4 4v14H6V3z"/><path d="M14 3v4h4"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4-2v-4L3 5z"/>',
  theme:
    '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none"/>',
};

export function icon(name, size = 20) {
  const body = ICONS[name] ?? ICONS.info;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

export const STATUS = {
  WAITING_PAYMENT: { label: 'Menunggu Pembayaran', tone: 'waiting', icon: 'clock' },
  PAYMENT_VERIFIED: { label: 'Pembayaran Diverifikasi', tone: 'verified', icon: 'shield' },
  READY_TO_PROCESS: { label: 'Siap Diproses', tone: 'ready', icon: 'box' },
  IN_PROCESS: { label: 'Diproses', tone: 'process', icon: 'cart' },
  PURCHASE_PROOF_UPLOADED: { label: 'Bukti Pembelian Diunggah', tone: 'proof', icon: 'file' },
  COMPLETED: { label: 'Selesai', tone: 'completed', icon: 'check' },
  FAILED_EXPIRED: { label: 'Gagal/Kadaluarsa', tone: 'failed', icon: 'alert' },
};

export function statusBadge(code) {
  const status = STATUS[code] ?? STATUS.WAITING_PAYMENT;
  return `<span class="status ${status.tone}">${icon(status.icon, 14)}<span>${status.label}</span></span>`;
}

export function pageDoc({ title, route, role, body }) {
  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} · Mockup NOTA</title>
  <link rel="stylesheet" href="../../packages/ui/src/design-system/tokens.css">
  <link rel="stylesheet" href="mockup.css">
</head>
<body class="mockup">
  <header class="mockup-bar">
    <span class="brand">NOTA · Mockup</span>
    <span class="route">${route}</span>
    <span>${role}</span>
    <span class="note"><span class="mockup-tag">Data contoh</span><a href="index.html">Katalog mockup</a></span>
  </header>
  ${body}
</body>
</html>
`;
}

export function callout(tone, title, text, iconName = 'info') {
  return `<div class="callout ${tone}">${icon(iconName, 18)}<div>${title ? `<strong>${title}</strong>` : ''}<span>${text}</span></div></div>`;
}

export function dataTable(headers, rows, { numeric = [] } = {}) {
  const head = headers
    .map((header, index) => `<th${numeric.includes(index) ? ' class="num"' : ''} scope="col">${header}</th>`)
    .join('');
  const body = rows
    .map(
      (row) =>
        `<tr>${row
          .map(
            (cell, index) =>
              `<td data-label="${headers[index]}"${numeric.includes(index) ? ' class="num"' : ''}>${cell}</td>`,
          )
          .join('')}</tr>`,
    )
    .join('');
  return `<div class="table-wrap"><table class="data-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
}

export function orderItemsTable(items = sample.order.items) {
  const rows = items.map((item) => [
    `<strong>${item.name}</strong><br><span class="small muted">${item.store}</span>`,
    money(item.price),
    money(item.fee),
    item.qty,
    money((item.price + item.fee) * item.qty),
  ]);
  return dataTable(['Menu / Toko', 'Harga menu', 'Fee jastip/unit', 'Qty', 'Subtotal'], rows, {
    numeric: [1, 2, 3, 4],
  });
}

export function summaryBox({ subtotal = sample.order.subtotal, fee = sample.order.fee, total = sample.order.total } = {}) {
  return `<div class="summary">
    <div class="summary-row"><span>Subtotal menu</span><span>${money(subtotal)}</span></div>
    <div class="summary-row"><span>Total fee jastip</span><span>${money(fee)}</span></div>
    <div class="summary-row total"><span>Total tagihan</span><span>${money(total)}</span></div>
  </div>`;
}

export function timeline(steps) {
  const rows = steps
    .map((step) => {
      const cls = step.state === 'done' ? 'done' : step.state === 'current' ? 'current' : '';
      const mark = step.state === 'done' ? icon('check', 12) : '';
      return `<li class="${cls}">
        <span class="tl-dot" aria-hidden="true">${mark}</span>
        <div>
          <span class="tl-time">${step.time}</span>
          <strong class="tl-title">${step.title}</strong>
          ${step.note ? `<p class="tl-note">${step.note}</p>` : ''}
        </div>
      </li>`;
    })
    .join('');
  return `<ol class="timeline">${rows}</ol>`;
}

export function kvList(rows) {
  return `<dl class="kv">${rows
    .map(([term, value]) => `<div class="kv-row"><dt>${term}</dt><dd>${value}</dd></div>`)
    .join('')}</dl>`;
}

export function options(values, selected) {
  return values
    .map((value) => `<option${value === selected ? ' selected' : ''}>${value}</option>`)
    .join('');
}

/* ---------- Storefront layout ---------- */

export function sfBrandTopbar() {
  return `<header class="sf-topbar">
    <div class="sf-brandline">
      <span class="brand-mark" aria-hidden="true">${sample.tenant.mark}</span>
      <div>
        <strong>${sample.tenant.name}</strong>
        <span>Storefront jastip · Bandung</span>
      </div>
    </div>
    <nav class="sf-actions" aria-label="Navigasi storefront">
      <button class="icon-btn" type="button" aria-label="Ganti mode terang atau gelap" title="Mode terang atau gelap">${icon('theme', 18)}</button>
      <a class="icon-link" href="storefront-track-verify.html">${icon('box', 18)}<span>Lacak</span></a>
      <a class="icon-link" href="storefront-account.html">${icon('user', 18)}<span>Akun</span></a>
    </nav>
  </header>`;
}

export function sfInnerTopbar({ title, back = 'storefront-catalog.html', backLabel = 'Kembali', right = '' }) {
  return `<header class="sf-topbar">
    <div class="row grow" style="gap:6px">
      <a class="icon-btn" href="${back}" aria-label="${backLabel}">${icon('left', 20)}</a>
      <div class="sf-brandline grow">
        <div class="grow">
          <strong>${title}</strong>
          <span>${sample.tenant.name}</span>
        </div>
      </div>
    </div>
    <div class="sf-actions">
      ${right}
      <button class="icon-btn" type="button" aria-label="Ganti mode terang atau gelap" title="Mode terang atau gelap">${icon('theme', 18)}</button>
    </div>
  </header>`;
}

export function sfPage({ topbar = '', content = '', narrow = false }) {
  return `<main class="sf-app" data-surface="storefront">${topbar}<div class="sf-wrap${narrow ? ' narrow' : ''}">${content}</div></main>`;
}

/* ---------- Backoffice layout ---------- */

const NAV = {
  admin: {
    surfaceSub: 'Backoffice Admin',
    brand: sample.tenant.name,
    mark: sample.tenant.mark,
    topTitle: sample.tenant.name,
    topSub: 'Admin Jastiper',
    groups: [
      {
        label: 'Operasional',
        items: [
          { key: 'dashboard', label: 'Dasbor', href: 'admin-dashboard.html', icon: 'dashboard' },
          { key: 'orders', label: 'Order', href: 'admin-orders.html', icon: 'order' },
        ],
      },
      {
        label: 'Katalog & Tim',
        items: [
          { key: 'menus', label: 'Menu', href: 'admin-menus.html', icon: 'menu' },
          { key: 'rejastipers', label: 'Re-Jastiper', href: 'admin-rejastipers.html', icon: 'users' },
        ],
      },
      {
        label: 'Pembayaran',
        items: [{ key: 'qris', label: 'QRIS', href: 'admin-qris.html', icon: 'qris' }],
      },
      {
        label: 'Sistem',
        items: [
          { key: 'reports', label: 'Laporan', href: 'admin-reports.html', icon: 'report' },
          { key: 'settings', label: 'Pengaturan', href: 'admin-settings.html', icon: 'settings' },
        ],
      },
    ],
    mobile: [
      { key: 'dashboard', label: 'Dasbor', href: 'admin-dashboard.html', icon: 'dashboard' },
      { key: 'orders', label: 'Order', href: 'admin-orders.html', icon: 'order' },
      { key: 'menus', label: 'Menu', href: 'admin-menus.html', icon: 'menu' },
    ],
    more: [
      { key: 'rejastipers', label: 'Re-Jastiper', href: 'admin-rejastipers.html', icon: 'users' },
      { key: 'qris', label: 'QRIS', href: 'admin-qris.html', icon: 'qris' },
      { key: 'reports', label: 'Laporan', href: 'admin-reports.html', icon: 'report' },
      { key: 'settings', label: 'Pengaturan', href: 'admin-settings.html', icon: 'settings' },
    ],
    topLinks: [
      { label: 'Lihat storefront', href: 'storefront-catalog.html', icon: 'store' },
      { label: 'Keluar', href: 'backoffice-login.html', icon: 'logout' },
    ],
  },
  rejastiper: {
    surfaceSub: 'Backoffice Re-Jastiper',
    brand: sample.tenant.name,
    mark: sample.tenant.mark,
    topTitle: sample.tenant.name,
    topSub: 'Re-Jastiper',
    groups: [
      {
        label: 'Operasional',
        items: [
          { key: 'dashboard', label: 'Dasbor', href: 'rejastiper-dashboard.html', icon: 'dashboard' },
          { key: 'pool', label: 'Pool Order', href: 'rejastiper-pool.html', icon: 'box' },
          { key: 'orders', label: 'Order Saya', href: 'rejastiper-orders.html', icon: 'order' },
        ],
      },
      {
        label: 'Akun',
        items: [{ key: 'tenant', label: 'Pindah Tenant', href: 'select-tenant.html', icon: 'users' }],
      },
    ],
    mobile: [
      { key: 'dashboard', label: 'Dasbor', href: 'rejastiper-dashboard.html', icon: 'dashboard' },
      { key: 'pool', label: 'Pool', href: 'rejastiper-pool.html', icon: 'box' },
      { key: 'orders', label: 'Order', href: 'rejastiper-orders.html', icon: 'order' },
      { key: 'tenant', label: 'Tenant', href: 'select-tenant.html', icon: 'users' },
    ],
    more: [],
    topLinks: [{ label: 'Keluar', href: 'backoffice-login.html', icon: 'logout' }],
  },
  super: {
    surfaceSub: 'Backoffice Super Admin',
    brand: 'Platform Jastip',
    mark: 'JP',
    topTitle: 'Platform Jastip',
    topSub: 'Super Admin',
    groups: [
      {
        label: 'Platform',
        items: [
          { key: 'dashboard', label: 'Dasbor', href: 'super-admin-dashboard.html', icon: 'dashboard' },
          { key: 'tenants', label: 'Tenant', href: 'super-admin-tenants.html', icon: 'store' },
          { key: 'domains', label: 'Domain', href: 'super-admin-domains.html', icon: 'globe' },
        ],
      },
      {
        label: 'Katalog',
        items: [
          { key: 'stores', label: 'Toko Global', href: 'super-admin-stores.html', icon: 'store' },
          { key: 'catalog', label: 'Menu Global', href: 'super-admin-catalog.html', icon: 'menu' },
        ],
      },
      {
        label: 'Pengguna & Monitoring',
        items: [
          { key: 'users', label: 'Pengguna', href: 'super-admin-users.html', icon: 'users' },
          { key: 'monitoring', label: 'Monitoring', href: 'super-admin-monitoring.html', icon: 'report' },
        ],
      },
    ],
    mobile: [
      { key: 'dashboard', label: 'Dasbor', href: 'super-admin-dashboard.html', icon: 'dashboard' },
      { key: 'tenants', label: 'Tenant', href: 'super-admin-tenants.html', icon: 'store' },
      { key: 'catalog', label: 'Katalog', href: 'super-admin-catalog.html', icon: 'menu' },
    ],
    more: [
      { key: 'domains', label: 'Domain', href: 'super-admin-domains.html', icon: 'globe' },
      { key: 'stores', label: 'Toko Global', href: 'super-admin-stores.html', icon: 'store' },
      { key: 'users', label: 'Pengguna', href: 'super-admin-users.html', icon: 'users' },
      { key: 'monitoring', label: 'Monitoring', href: 'super-admin-monitoring.html', icon: 'report' },
    ],
    topLinks: [{ label: 'Keluar', href: 'backoffice-login.html', icon: 'logout' }],
  },
};

export function boShell({ role, current, body }) {
  const nav = NAV[role];
  const navLink = (item, className) => {
    const active = item.key === current;
    return `<a class="${className}" href="${item.href}"${active ? ' aria-current="page"' : ''}>${icon(item.icon, 18)}<span>${item.label}</span></a>`;
  };
  const sidebar = `<aside class="bo-sidebar">
    <a class="bo-brand" href="${nav.groups[0].items[0].href}">
      <span class="brand-mark" aria-hidden="true">${nav.mark}</span>
      <div><strong>${nav.brand}</strong><span>${nav.surfaceSub}</span></div>
    </a>
    ${nav.groups
      .map(
        (group) => `<div class="bo-nav-group">
          <div class="bo-nav-label">${group.label}</div>
          ${group.items.map((item) => navLink(item, 'bo-nav-link')).join('')}
        </div>`,
      )
      .join('')}
    <div class="bo-sidebar-foot">${nav.brand} · ${nav.topSub}</div>
  </aside>`;
  const topbar = `<header class="bo-topbar">
    <div class="tenant-chip">
      <span class="brand-mark sm" aria-hidden="true">${nav.mark}</span>
      <div class="grow"><strong>${nav.topTitle}</strong><span>${nav.topSub}</span></div>
    </div>
    <div class="top-actions">
      <button class="icon-btn" type="button" aria-label="Ganti mode terang atau gelap" title="Mode terang atau gelap">${icon('theme', 18)}</button>
      ${nav.topLinks
        .map(
          (link) =>
            `<a class="icon-btn" href="${link.href}" aria-label="${link.label}" title="${link.label}">${icon(link.icon, 18)}</a>`,
        )
        .join('')}
    </div>
  </header>`;
  const more = nav.more.length
    ? `<details class="mobile-more">
        <summary>${icon('hamburger', 20)}<span>Lainnya</span></summary>
        <div class="mobile-more-sheet">${nav.more
          .map((item) => `<a href="${item.href}">${icon(item.icon, 18)}<span>${item.label}</span></a>`)
          .join('')}</div>
      </details>`
    : '';
  const mobileNav = `<nav class="mobile-nav" aria-label="Navigasi utama">${nav.mobile
    .map((item) => navLink(item, ''))
    .join('')}${more}</nav>`;
  return `<div class="bo-app" data-surface="backoffice"><div class="bo-shell">${sidebar}<div class="bo-column">${topbar}<main class="bo-main">${body}</main>${mobileNav}</div></div></div>`;
}

export function writeMockup(file, content) {
  const target = join(outDir, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

export function phoneFrames(frames) {
  return `<div class="mock-frames">${frames
    .map(
      (frame) => `<section class="phone-frame" id="${frame.id}">
        <div class="frame-label">${frame.label}</div>
        <div class="sf-app" data-surface="storefront">${frame.body}</div>
      </section>`,
    )
    .join('')}</div>`;
}

export const sfInnerWrap = (inner) => `<div class="sf-wrap">${inner}</div>`;

export const formatDate = sample.dates.today;
