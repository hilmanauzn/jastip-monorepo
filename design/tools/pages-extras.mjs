import { callout, icon, money, pageDoc, sample, statusBadge, summaryBox } from './lib.mjs';

const swatch = (name, value) => `<div class="swatch"><i style="background:${value}"></i><strong>${name}</strong><br><span class="mono">${value}</span></div>`;

const statusRow = (code) => `<div class="between" style="padding:6px 0;border-bottom:1px dashed var(--surface-border)">
  <span class="mono">${code}</span>${statusBadge(code)}
</div>`;

export const designSystemPage = pageDoc({
  title: 'Design system NOTA',
  route: 'Specimen token, tipografi, komponen, status',
  role: 'Design system',
  body: `<main class="bo-app" data-surface="backoffice" style="padding:24px 16px 64px">
  <div class="sf-wrap" style="max-width:1120px">
    <div class="page-head">
      <div>
        <h1>NOTA v3.1</h1>
        <p>Spesimen sistem desain konsep baru, terang dan gelap. Token sumber: packages/ui/src/design-system/tokens.ts dan tokens.css.</p>
      </div>
      <div class="page-actions"><a class="btn secondary" href="index.html">Katalog mockup</a></div>
    </div>

    ${callout('info', 'Dial desain: ENERGY 2 / RHYTHM 2 / MOTION 1.', 'Satu sistem, dua permukaan dan dua tema. Storefront hangat dengan aksen brand tenant; backoffice tenang dengan Daun hijau. Mode terang dan gelap sama-sama memenuhi WCAG 2.1 AA.')}

    <section class="card mt-4" data-surface="storefront">
      <h2 class="card-title">Storefront tokens</h2>
      <div class="swatch-grid">
        ${swatch('paper-50', '#FFF9EE')}
        ${swatch('white', '#FFFFFF')}
        ${swatch('paper-100', '#FBF3E4')}
        ${swatch('sambal-600 (brand default)', '#B93E1C')}
        ${swatch('sambal-700', '#9E3318')}
        ${swatch('sambal-50', '#FDF0EA')}
        ${swatch('ink-950', '#161A17')}
        ${swatch('ink-600', '#4B544E')}
        ${swatch('border kontrol', '#8C7D66')}
      </div>
      <p class="page-note mt-3" style="margin-bottom:0">Kontras: ink-950 di paper-50 = 16.78:1; ink-500 di paper-50 = 5.40:1; putih di sambal-600 = 5.57:1.</p>
    </section>

    <section class="card mt-4" data-surface="backoffice">
      <h2 class="card-title">Backoffice tokens</h2>
      <div class="swatch-grid">
        ${swatch('backoffice bg', '#F2F5F3')}
        ${swatch('white surface', '#FFFFFF')}
        ${swatch('ink-50', '#F2F5F3')}
        ${swatch('daun-700 (aksi utama)', '#0F5A43')}
        ${swatch('daun-800', '#0B4433')}
        ${swatch('daun-50', '#EAF4EF')}
        ${swatch('sidebar', '#13201B')}
        ${swatch('sidebar muted', '#A7B8AF')}
        ${swatch('border kontrol', '#7A877F')}
      </div>
      <p class="page-note mt-3" style="margin-bottom:0">Kontras: putih di daun-700 = 8.19:1; teks sidebar #E7EFEA di #13201B = 14.34:1; border kontrol #7A877F di putih = 3.75:1.</p>
    </section>

    <section class="card mt-4" data-surface="storefront" data-theme="dark">
      <h2 class="card-title">Storefront tokens (mode gelap)</h2>
      <div class="swatch-grid">
        ${swatch('surface-bg', '#14110D')}
        ${swatch('surface-card', '#1E1A15')}
        ${swatch('surface-subtle', '#27221C')}
        ${swatch('text-primary', '#F9F2E6')}
        ${swatch('text-muted', '#B5AA99')}
        ${swatch('border kontrol', '#9C8D78')}
        ${swatch('brand solid default', '#B93E1C')}
        ${swatch('brand ink', '#F3B69E')}
        ${swatch('brand soft', '#3A1D13')}
      </div>
      <p class="page-note mt-3" style="margin-bottom:0">Kontras: text-primary di surface-bg = 16.91:1; text-muted di surface-card = 7.56:1; putih di brand solid = 5.57:1; brand ink di surface-card = 9.88:1; border kontrol di surface-bg = 5.82:1.</p>
    </section>

    <section class="card mt-4" data-surface="backoffice" data-theme="dark">
      <h2 class="card-title">Backoffice tokens (mode gelap)</h2>
      <div class="swatch-grid">
        ${swatch('surface-bg', '#0F1512')}
        ${swatch('surface-card', '#161F1B')}
        ${swatch('surface-subtle', '#1E2A24')}
        ${swatch('text-primary', '#F0F5F1')}
        ${swatch('text-muted', '#A6B6AD')}
        ${swatch('border kontrol', '#869B90')}
        ${swatch('accent', '#1D7B5C')}
        ${swatch('accent ink', '#A8D8C2')}
        ${swatch('sidebar', '#0B110E')}
      </div>
      <p class="page-note mt-3" style="margin-bottom:0">Kontras: text-primary di surface-bg = 16.75:1; text-muted di surface-card = 7.96:1; putih di accent = 5.20:1; accent ink di surface-card = 10.65:1; border kontrol di surface-bg = 6.25:1.</p>
    </section>

    <section class="card mt-4" data-surface="storefront">
      <h2 class="card-title">Tipografi</h2>
      <p style="font-size:28px;font-weight:800;line-height:1.2;margin:0 0 4px">Judul brand storefront</p>
      <p style="font-size:20px;font-weight:700;margin:0 0 4px">Judul bagian</p>
      <p style="margin:0 0 4px">Isi 15px: Pilih menu, lihat harga menu dan fee jastip terpisah.</p>
      <p class="small muted" style="margin:0 0 8px">Metadata 12px: 30 Des 2026, 14.05 WIB</p>
      <p class="mono" style="margin:0">Kode monospaced: ORD-20261230-000124 · JST-20261230-482913</p>
      <hr class="divider">
      <div class="row wrap">
        <button class="btn primary" type="button">Buat Order</button>
        <button class="btn secondary" type="button">Kembali</button>
        <button class="btn soft" type="button">Tambah menu</button>
        <button class="btn danger" type="button">Tolak Bukti Bayar</button>
        <button class="btn primary" type="button" disabled>Nonaktif</button>
      </div>
      <div class="form-grid two mt-4">
        <div class="field">
          <label class="label" for="specimen-input">Nomor HP/WhatsApp</label>
          <input class="input" id="specimen-input" placeholder="0812-3456-7890">
          <span class="helper">Input 16px mencegah zoom di iOS.</span>
        </div>
        <div class="field">
          <label class="label" for="specimen-error">Contoh galat</label>
          <input class="input" id="specimen-error" aria-invalid="true" value="0812">
          <span class="error-text" id="specimen-error-text">Nomor HP belum lengkap.</span>
        </div>
      </div>
    </section>

    <section class="card mt-4" data-surface="backoffice">
      <h2 class="card-title">Komponen backoffice</h2>
      <div class="row wrap mb-3">
        <button class="btn primary" type="button">Simpan Perubahan</button>
        <button class="btn secondary" type="button">Batal</button>
        <button class="btn ghost" type="button">Lihat detail</button>
        <button class="btn outline-danger" type="button">Tandai Gagal/Kadaluarsa</button>
      </div>
      <div class="row wrap">
        <button class="switch is-on" type="button" role="switch" aria-checked="true"><span class="switch-track"></span><span class="small">Aktif</span></button>
        <button class="switch" type="button" role="switch" aria-checked="false"><span class="switch-track"></span><span class="small">Nonaktif</span></button>
      </div>
      <div class="grid cols-2 mt-4">
        <div class="card">
          <h3 class="card-title">Harga menu dan fee terpisah</h3>
          ${summaryBox({ subtotal: 40000, fee: 10000, total: 50000 })}
          <p class="page-note mt-2" style="margin-bottom:0">Contoh PRD A-01: menu ${money(20000)} × 2 + fee ${money(5000)} × 2.</p>
        </div>
        <div class="card">
          <h3 class="card-title">Status order</h3>
          ${Object.keys({
            WAITING_PAYMENT: 1,
            PAYMENT_VERIFIED: 1,
            READY_TO_PROCESS: 1,
            IN_PROCESS: 1,
            PURCHASE_PROOF_UPLOADED: 1,
            COMPLETED: 1,
            FAILED_EXPIRED: 1,
          })
            .map(statusRow)
            .join('')}
        </div>
      </div>
    </section>

    <section class="card mt-4">
      <h2 class="card-title">Motif NOTA</h2>
      <p class="small muted">Garis putus-putus memisahkan harga menu dan fee jastip di kartu menu, ringkasan, receipt, dan tracking. Nomor order, receipt, dan resi memakai JetBrains Mono. Warna status selalu disertai label dan ikon. Mode gelap memakai token permukaan terpisah, bukan inversi paksa, dengan receipt PNG dan QRIS tetap di kanvas terang agar dapat dicetak dan dipindai.</p>
      <div class="row wrap">
        <a class="btn primary" href="storefront-catalog.html">Contoh storefront</a>
        <a class="btn secondary" href="storefront-catalog-dark.html">Storefront gelap</a>
        <a class="btn secondary" href="receipt-template.html">Lihat receipt</a>
        <a class="btn secondary" href="admin-dashboard.html">Contoh backoffice</a>
        <a class="btn secondary" href="admin-dashboard-dark.html">Backoffice gelap</a>
      </div>
    </section>
  </div>
</main>`,
});

export const receiptTemplate = pageDoc({
  title: 'Receipt template',
  route: 'Template receipt PNG acuan 720px',
  role: 'Sistem',
  body: `<main data-surface="storefront" style="background:#E7E2D8;padding:24px 12px;overflow-x:auto">
  <style>
    .receipt-sheet {
      width: 720px;
      margin: 0 auto;
      padding: 32px;
      background: #FFFFFF;
      color: var(--ink-950);
      font-family: var(--font-sans);
      font-size: 14px;
      line-height: 1.5;
      border: 1px solid var(--surface-border);
      border-radius: 12px;
    }
    .receipt-sheet h1 { margin: 0; font-size: 24px; line-height: 1.2; }
    .receipt-sheet h2 { margin: 0 0 8px; font-size: 15px; }
    .receipt-sheet .rs-head { display: flex; justify-content: space-between; gap: 24px; padding-bottom: 18px; border-bottom: 2px dashed var(--surface-border-strong); }
    .receipt-sheet .rs-brand { display: flex; gap: 12px; align-items: center; }
    .receipt-sheet .rs-mark { width: 48px; height: 48px; display: grid; place-items: center; border-radius: 12px; background: var(--sambal-50); color: var(--sambal-700); font-weight: 800; font-size: 18px; border: 1px solid var(--surface-border); }
    .receipt-sheet .rs-meta { text-align: right; font-size: 12px; color: var(--ink-600); }
    .receipt-sheet .rs-meta strong { display: block; color: var(--ink-950); font-size: 13px; }
    .receipt-sheet .rs-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; padding: 18px 0; border-bottom: 1px dashed var(--surface-border-strong); }
    .receipt-sheet .rs-label { color: var(--ink-600); font-size: 12px; display: block; }
    .receipt-sheet .rs-strong { font-weight: 700; }
    .receipt-sheet table { width: 100%; border-collapse: collapse; margin-top: 12px; }
    .receipt-sheet th, .receipt-sheet td { padding: 8px 4px; border-bottom: 1px solid var(--surface-border); text-align: left; vertical-align: top; }
    .receipt-sheet th { font-size: 11px; color: var(--ink-600); font-weight: 600; }
    .receipt-sheet .num { text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
    .receipt-sheet .rs-totals { margin-left: auto; width: 320px; margin-top: 16px; display: grid; gap: 6px; }
    .receipt-sheet .rs-total-row { display: flex; justify-content: space-between; gap: 24px; }
    .receipt-sheet .rs-total-row.grand { border-top: 2px dashed var(--surface-border-strong); padding-top: 10px; font-size: 17px; font-weight: 800; }
    .receipt-sheet .rs-paying { margin-top: 20px; padding: 16px; border: 1px solid var(--surface-border); border-radius: 10px; background: var(--paper-50); }
    .receipt-sheet .rs-foot { margin-top: 20px; padding-top: 14px; border-top: 1px dashed var(--surface-border-strong); font-size: 11px; color: var(--ink-600); display: flex; justify-content: space-between; gap: 24px; }
    .receipt-sheet .rs-mono { font-family: var(--font-mono); font-size: 12px; }
  </style>
  <article class="receipt-sheet" id="receipt-sheet">
    <header class="rs-head">
      <div class="rs-brand">
        <span class="rs-mark" aria-hidden="true">DJ</span>
        <div>
          <h1>${sample.tenant.name}</h1>
          <div style="color:var(--ink-600);font-size:13px">Storefront jastip · ${sample.tenant.domain}</div>
          <div style="color:var(--ink-600);font-size:13px">WA ${sample.tenant.phone}</div>
        </div>
      </div>
      <div class="rs-meta">
        <strong>RECEIPT</strong>
        <span class="rs-mono">${sample.order.receipt}</span><br>
        <span>Dibuat 30 Des 2026, 14.18 WIB</span>
      </div>
    </header>

    <section class="rs-grid">
      <div>
        <span class="rs-label">Nomor order</span>
        <div class="rs-strong rs-mono">${sample.order.number}</div>
        <span class="rs-label" style="margin-top:10px">Nomor resi</span>
        <div class="rs-strong rs-mono">${sample.order.resi}</div>
      </div>
      <div>
        <span class="rs-label">Customer</span>
        <div class="rs-strong">${sample.customer.name}</div>
        <div>${sample.customer.phone}</div>
        <span class="rs-label" style="margin-top:10px">Status</span>
        <div class="rs-strong">Pembayaran Diverifikasi</div>
      </div>
    </section>

    <section>
      <h2 style="margin-top:16px">Item order</h2>
      <table>
        <thead>
          <tr><th>Menu / Toko</th><th class="num">Qty</th><th class="num">Harga menu</th><th class="num">Fee jastip/unit</th><th class="num">Subtotal</th></tr>
        </thead>
        <tbody>
          ${sample.order.items
            .map(
              (item) => `<tr>
                <td><strong>${item.name}</strong><br><span style="color:var(--ink-600);font-size:12px">${item.store}${item.note ? ` · ${item.note}` : ''}</span></td>
                <td class="num">${item.qty}</td>
                <td class="num">${money(item.price)}</td>
                <td class="num">${money(item.fee)}</td>
                <td class="num">${money((item.price + item.fee) * item.qty)}</td>
              </tr>`,
            )
            .join('')}
        </tbody>
      </table>
      <div class="rs-totals">
        <div class="rs-total-row"><span>Subtotal menu</span><span class="rs-strong">${money(sample.order.subtotal)}</span></div>
        <div class="rs-total-row"><span>Total fee jastip</span><span class="rs-strong">${money(sample.order.fee)}</span></div>
        <div class="rs-total-row grand"><span>Total tagihan</span><span>${money(sample.order.total)}</span></div>
      </div>
    </section>

    <section class="rs-paying">
      <h2>Pembayaran</h2>
      <div class="row wrap" style="justify-content:space-between">
        <span>Metode: <strong>QRIS statis</strong></span>
        <span>${sample.qris.label} · ${sample.qris.merchant}</span>
        <span>Diverifikasi oleh <strong>${sample.admin.name}</strong></span>
      </div>
      <p style="margin:10px 0 0;font-size:12px;color:var(--ink-600)">Simpan receipt ini dan nomor resi. Tracking: <span class="rs-mono">https://${sample.tenant.domain}/track/&lt;trackingToken&gt;</span></p>
    </section>

    <footer class="rs-foot">
      <span>Receipt dibuat otomatis oleh sistem setelah pembayaran diverifikasi. Harga menu dan fee jastip ditampilkan terpisah.</span>
      <span style="white-space:nowrap">Contoh desain · data contoh</span>
    </footer>
  </article>
</main>`,
});
