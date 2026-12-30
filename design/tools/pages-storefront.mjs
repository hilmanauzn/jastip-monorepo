import {
  callout,
  dataTable,
  icon,
  kvList,
  money,
  orderItemsTable,
  pageDoc,
  sample,
  sfBrandTopbar,
  sfInnerTopbar,
  sfPage,
  statusBadge,
  summaryBox,
  timeline,
  phoneFrames,
} from './lib.mjs';

const cartItem = (item) => {
  const menuTotal = item.price * item.qty;
  const feeTotal = item.fee * item.qty;
  return `<article class="card">
    <div class="between align-start">
      <div class="grow">
        <h3 class="card-title" style="margin-bottom:2px">${item.name}</h3>
        <div class="small muted">${item.store}</div>
      </div>
      <button class="icon-btn" type="button" aria-label="Hapus ${item.name}">${icon('trash', 18)}</button>
    </div>
    <div class="price-split">
      <div class="price-line"><span>Harga menu ${money(item.price)} × ${item.qty}</span><strong>${money(menuTotal)}</strong></div>
      <div class="price-line"><span>Fee jastip ${money(item.fee)} × ${item.qty}</span><strong>${money(feeTotal)}</strong></div>
    </div>
    <div class="between mt-3">
      <div class="qty-stepper" role="group" aria-label="Jumlah ${item.name}">
        <button type="button" aria-label="Kurangi jumlah ${item.name}">${icon('minus', 16)}</button>
        <span>${item.qty}</span>
        <button type="button" aria-label="Tambah jumlah ${item.name}">${icon('plus', 16)}</button>
      </div>
      <strong class="tabular">${money(menuTotal + feeTotal)}</strong>
    </div>
  </article>`;
};

const menuCard = ({ name, store, description, price, fee, qty = 1, available = true, alt = false }) => {
  const mediaLabel = `[Placeholder foto menu: ${name}]`;
  return `<article class="menu-card">
    <div class="menu-media${alt ? ' alt' : ''}">${mediaLabel}</div>
    <div class="menu-card-body">
      <span class="store-label">${store}</span>
      <h3>${name}</h3>
      <p class="menu-desc">${description}</p>
      <span class="stock-note${available ? '' : ' is-off'}">${icon(available ? 'check' : 'clock', 14)}${available ? 'Tersedia' : 'Sedang tidak tersedia'}</span>
      <div class="price-split">
        <div class="price-line"><span>Harga menu</span><strong>${money(price)}</strong></div>
        <div class="price-line"><span>Fee jastip per unit</span><strong>${money(fee)}</strong></div>
      </div>
      <div class="menu-footer">
        <div class="qty-stepper" role="group" aria-label="Jumlah ${name}">
          <button type="button" aria-label="Kurangi jumlah ${name}">${icon('minus', 16)}</button>
          <span>${qty}</span>
          <button type="button" aria-label="Tambah jumlah ${name}">${icon('plus', 16)}</button>
        </div>
        <button class="btn primary sm" type="button"${available ? '' : ' disabled'}>Tambah</button>
      </div>
    </div>
  </article>`;
};

const catalogBody = sfPage({
  topbar: sfBrandTopbar(),
  content: `
    <section class="sf-hero">
      <h1>Titip jajan viral Bandung, dibelikan langsung.</h1>
      <p>Pilih menu dari etalase Dapur Jajan Bandung. Harga menu dan fee jastip selalu ditampilkan terpisah.</p>
      <div class="contact-row">
        <span>Admin: ${sample.tenant.name}</span>
        <a href="https://wa.me/6281234567890" aria-label="Hubungi Admin lewat WhatsApp">${icon('chat', 18)}<span>${sample.tenant.phone}</span></a>
      </div>
    </section>

    <div class="search-box">
      ${icon('search', 20)}
      <label class="sr-only" for="catalog-search">Cari menu atau Toko</label>
      <input id="catalog-search" type="search" placeholder="Cari menu atau Toko" autocomplete="off">
    </div>

    <div class="chips" role="group" aria-label="Filter katalog">
      <button class="chip is-active" type="button" aria-pressed="true">Semua</button>
      <button class="chip" type="button" aria-pressed="false">Seblak Bu Rini</button>
      <button class="chip" type="button" aria-pressed="false">Batagor Riri</button>
      <button class="chip" type="button" aria-pressed="false">Menu custom</button>
      <button class="chip" type="button" aria-pressed="false">Oleh-oleh</button>
    </div>
    <p class="small muted">Fee jastip tenant ${money(sample.tenant.fee)} per unit. Harga menu dan fee jastip dihitung terpisah.</p>

    <section class="menu-group" aria-labelledby="group-seblak">
      <div class="group-head">
        <h2 id="group-seblak">Seblak Bu Rini</h2>
        <span>2 menu</span>
      </div>
      <div class="menu-grid">
        ${menuCard({
          name: 'Seblak Jeletot',
          store: 'Seblak Bu Rini',
          description: 'Seblak kuah pedas level 3, kerupuk, telur, dan ceker.',
          price: 20000,
          fee: 5000,
          qty: 1,
        })}
        ${menuCard({
          name: 'Cireng Isi Ayam',
          store: 'Seblak Bu Rini',
          description: 'Cireng isi ayam suwir dengan bumbu rujak.',
          price: 15000,
          fee: 5000,
          available: false,
          alt: true,
        })}
      </div>
    </section>

    <section class="menu-group" aria-labelledby="group-batagor">
      <div class="group-head">
        <h2 id="group-batagor">Batagor Riri</h2>
        <span>1 menu</span>
      </div>
      <div class="menu-grid">
        ${menuCard({
          name: 'Batagor Riri Komplit',
          store: 'Batagor Riri',
          description: 'Batagor dan siomay rebus, bumbu kacang, jeruk limau.',
          price: 25000,
          fee: 5000,
          qty: 1,
          alt: true,
        })}
      </div>
    </section>

    <section class="menu-group" aria-labelledby="group-custom">
      <div class="group-head">
        <h2 id="group-custom">Menu Custom Tenant</h2>
        <span>1 menu</span>
      </div>
      <div class="menu-grid">
        ${menuCard({
          name: 'Paket Oleh-oleh Dapur Jajan',
          store: 'Berdiri sendiri',
          description: 'Paket 3 jajan kering pilihan, dikemas untuk dibawa pulang.',
          price: 45000,
          fee: 5000,
          qty: 1,
        })}
      </div>
    </section>

    <div class="sticky-cart">
      <div class="grow">
        <span class="total-label">3 item di keranjang</span>
        <span class="total-value">${money(sample.order.total)}</span>
        <span class="small muted" style="display:block">Subtotal menu ${money(sample.order.subtotal)} + fee jastip ${money(sample.order.fee)}</span>
      </div>
      <a class="btn primary" href="storefront-cart.html">Lihat keranjang</a>
    </div>
    <p class="small muted mt-3">Total final dihitung ulang server saat order dibuat.</p>
  `,
});

const cartPageBody = sfPage({
  narrow: true,
  topbar: sfInnerTopbar({
    title: 'Keranjang',
    right: `<a class="icon-link" href="storefront-track-verify.html">${icon('box', 18)}<span>Lacak</span></a>`,
  }),
  content: `
    <h1 class="sr-only">Keranjang</h1>
    <div class="stack mt-3">
      ${sample.order.items.map(cartItem).join('')}
    </div>

    <section class="card mt-4" aria-labelledby="cart-summary-title">
      <h2 class="card-title" id="cart-summary-title">Ringkasan</h2>
      ${summaryBox()}
      <hr class="divider">
      <p class="small muted" style="margin:0">Total final dihitung ulang server saat order dibuat. Harga menu dan fee jastip tidak pernah digabung.</p>
    </section>

    <div class="sticky-cta">
      <a class="btn primary lg block" href="storefront-checkout.html">Lanjut ke Checkout</a>
      <a class="btn ghost block mt-2" href="storefront-catalog.html">Tambah menu lain</a>
    </div>
  `,
});

const checkoutBody = sfPage({
  narrow: true,
  topbar: sfInnerTopbar({ title: 'Checkout', back: 'storefront-cart.html', backLabel: 'Kembali ke keranjang' }),
  content: `
    <h1 class="sr-only">Checkout</h1>
    <section class="card mt-3">
      <h2 class="card-title">Ringkasan order</h2>
      <div class="stack tight">
        ${sample.order.items
          .map(
            (item) => `<div class="between small">
              <span>${item.name} × ${item.qty}</span>
              <strong class="tabular">${money((item.price + item.fee) * item.qty)}</strong>
            </div>`,
          )
          .join('')}
      </div>
      <hr class="divider">
      ${summaryBox()}
    </section>

    <section class="card mt-4" aria-labelledby="checkout-customer-title">
      <h2 class="card-title" id="checkout-customer-title">Data customer</h2>
      <p class="small muted">Guest checkout tidak perlu akun. Akun opsional agar riwayat order tersimpan.</p>
      <div class="form-grid mt-3">
        <div class="field">
          <label class="label" for="checkout-name">Nama lengkap</label>
          <input class="input" id="checkout-name" name="name" autocomplete="name" value="Rani Puspita" required>
        </div>
        <div class="field">
          <label class="label" for="checkout-phone">Nomor HP/WhatsApp</label>
          <input class="input" id="checkout-phone" name="phone" inputmode="tel" autocomplete="tel" value="0812-3456-7890" required>
          <span class="helper">Dipakai untuk verifikasi saat tracking order. Format disimpan sebagai +62.</span>
        </div>
        <div class="field">
          <label class="label" for="checkout-note">Catatan (opsional)</label>
          <textarea class="textarea" id="checkout-note" name="note" placeholder="Contoh: beli seblak level 3, tanpa sosis"></textarea>
        </div>
      </div>
      <div class="callout neutral mt-3">
        ${icon('user', 18)}
        <div><strong>Sudah punya akun tenant ini?</strong><span><a href="storefront-account.html#login">Masuk atau buat akun</a> agar order masuk riwayat. Tetap bisa lanjut sebagai tamu.</span></div>
      </div>
    </section>

    <div class="callout info mt-4">
      ${icon('shield', 18)}
      <div><strong>Pembayaran QRIS statis, verifikasi manual.</strong><span>Setelah order dibuat, Anda melihat QRIS tenant, instruksi, dan form unggah bukti bayar. Total final dihitung ulang server.</span></div>
    </div>

    <div class="sticky-cta">
      <button class="btn primary lg block" type="button">Buat Order</button>
      <p class="small muted mt-2" style="text-align:center;margin-bottom:0">Tombol nonaktif saat request berjalan untuk mencegah double submit.</p>
    </div>
  `,
});

const orderWaitingBody = sfPage({
  narrow: true,
  topbar: sfInnerTopbar({
    title: 'Order',
    back: 'storefront-catalog.html',
    backLabel: 'Kembali ke katalog',
    right: `<a class="icon-link" href="storefront-track-verify.html">${icon('box', 18)}<span>Lacak</span></a>`,
  }),
  content: `
    <section class="mt-3">
      <div class="between wrap mb-3">
        <div>
          <span class="mono">${sample.order.number}</span>
          <h1 class="card-title" style="font-size:22px;margin:4px 0 0">Menunggu Pembayaran</h1>
          <p class="small muted" style="margin:2px 0 0">Dibuat ${sample.order.time}</p>
        </div>
        ${statusBadge('WAITING_PAYMENT')}
      </div>
      ${callout('warning', 'Selesaikan pembayaran lalu unggah bukti bayar.', 'Admin Jastiper memverifikasi manual. Order baru diproses setelah pembayaran diverifikasi.', 'clock')}
    </section>

    <section class="card mt-4">
      <h2 class="card-title">Item order</h2>
      ${orderItemsTable()}
      <hr class="divider">
      ${summaryBox()}
    </section>

    <section class="card mt-4" aria-labelledby="payment-title">
      <h2 class="card-title" id="payment-title">Pembayaran</h2>
      <div class="between mb-3">
        <span class="muted">Nominal yang harus dibayar</span>
        <strong class="tabular" style="font-size:22px">${money(sample.order.total)}</strong>
      </div>
      <div class="qr-panel">
        <div class="qr-box">${icon('qris', 48)}<span>Gambar QRIS statis tenant<br>(snapshot order)</span></div>
        <div style="text-align:center">
          <strong>${sample.qris.merchant}</strong>
          <div class="small muted">${sample.qris.label}</div>
        </div>
        <button class="btn secondary" type="button">${icon('download', 18)}<span>Unduh QRIS</span></button>
      </div>
      <hr class="divider">
      <ol class="small" style="margin:0;padding-left:18px;display:grid;gap:4px">
        <li>Buka aplikasi bank atau e-wallet, lalu pilih QRIS.</li>
        <li>Pindai gambar di atas atau unggah dari galeri.</li>
        <li>Pastikan nama merchant <strong>${sample.qris.merchant}</strong>.</li>
        <li>Bayar tepat ${money(sample.order.total)}.</li>
        <li>Unggah bukti bayar dan isi nama pengirim.</li>
      </ol>
    </section>

    <section class="card mt-4" aria-labelledby="upload-proof-title">
      <h2 class="card-title" id="upload-proof-title">Unggah bukti bayar</h2>
      ${callout('neutral', 'Status bukti bayar: belum diunggah.', 'Batas ukuran 5 MB. Tipe JPG, PNG, WebP, atau PDF.')}
      <form class="form-grid mt-3" action="#" method="post">
        <div class="field field-full">
          <span class="label">Bukti bayar</span>
          <label class="upload-box" for="proof-file">
            ${icon('camera', 24)}
            <strong>Ambil foto atau pilih gambar</strong>
            <span class="small muted">JPG, PNG, WebP, atau PDF, maks 5 MB</span>
            <input class="sr-only" id="proof-file" type="file" accept="image/*,application/pdf">
          </label>
        </div>
        <div class="field">
          <label class="label" for="sender-name">Nama pengirim</label>
          <input class="input" id="sender-name" name="senderName" autocomplete="name" value="Rani Puspita" required>
          <span class="helper">Sesuai nama di rekening atau aplikasi pembayaran.</span>
        </div>
        <div class="field">
          <label class="label" for="proof-note">Catatan (opsional)</label>
          <input class="input" id="proof-note" name="note" placeholder="Contoh: bayar pukul 14.10 WIB">
        </div>
        <button class="btn primary block field-full" type="button">${icon('upload', 18)}<span>Kirim Bukti Bayar</span></button>
      </form>
      <p class="small muted mt-3" style="margin-bottom:0">Jika bukti ditolak, alasan tampil di halaman ini dan Anda bisa mengunggah ulang.</p>
    </section>

    <div class="card mt-4">
      ${kvList([
        ['Status order', '<span class="mono">WAITING_PAYMENT</span>'],
        ['QRIS dipakai', `${sample.qris.label} · ${sample.qris.merchant}`],
        ['Link order', 'Tautan ini rahasia, jangan dibagikan'],
      ])}
    </div>
  `,
});

const orderVerifiedBody = sfPage({
  narrow: true,
  topbar: sfInnerTopbar({
    title: 'Order',
    back: 'storefront-catalog.html',
    backLabel: 'Kembali ke katalog',
    right: `<a class="icon-link" href="storefront-track-verify.html">${icon('box', 18)}<span>Lacak</span></a>`,
  }),
  content: `
    <section class="mt-3">
      <div class="between wrap mb-3">
        <div>
          <span class="mono">${sample.order.number}</span>
          <h1 class="card-title" style="font-size:22px;margin:4px 0 0">Pembayaran Diverifikasi</h1>
          <p class="small muted" style="margin:2px 0 0">Diverifikasi 30 Des 2026, 14.18 WIB</p>
        </div>
        ${statusBadge('PAYMENT_VERIFIED')}
      </div>
      ${callout('success', 'Pembayaran sudah diverifikasi.', 'Receipt dan nomor resi sudah terbit. Admin Jastiper akan menandai order siap diproses.', 'shield')}
    </section>

    <section class="card mt-4" aria-labelledby="receipt-title">
      <div class="between">
        <h2 class="card-title" id="receipt-title" style="margin:0">Receipt</h2>
        <span class="mono">${sample.order.receipt}</span>
      </div>
      <img class="receipt-preview mt-3" src="receipt-sample.png" width="720" height="830" alt="Pratinjau receipt order ${sample.order.number}">
      <a class="btn primary block mt-3" href="receipt-sample.png" download>${icon('download', 18)}<span>Unduh receipt (PNG)</span></a>
    </section>

    <section class="card mt-4" aria-labelledby="resi-title">
      <h2 class="card-title" id="resi-title">Nomor resi</h2>
      <div class="between wrap">
        <span class="mono" style="font-size:16px">${sample.order.resi}</span>
        <button class="btn secondary sm" type="button">${icon('copy', 16)}<span>Salin</span></button>
      </div>
      <p class="small muted mt-2" style="margin-bottom:12px">Simpan nomor resi untuk tracking atau unggah bukti pembelian.</p>
      <a class="btn secondary block" href="storefront-track-detail.html">Lacak order ini</a>
    </section>

    <section class="card mt-4">
      <h2 class="card-title">Status order</h2>
      ${timeline([
        { time: '30 Des 2026, 14.05 WIB', title: 'Order dibuat', note: 'Menunggu pembayaran.', state: 'done' },
        { time: '30 Des 2026, 14.18 WIB', title: 'Pembayaran diverifikasi', note: 'Receipt dan resi terbit.', state: 'current' },
        { time: 'Berikutnya', title: 'Siap diproses', note: 'Admin menandai order siap dikerjakan.', state: 'upcoming' },
      ])}
      <button class="btn ghost block mt-3" type="button">${icon('refresh', 18)}<span>Muat ulang status</span></button>
    </section>

    <section class="card mt-4">
      <h2 class="card-title">Ringkasan tagihan</h2>
      ${summaryBox()}
      <p class="small muted mt-2" style="margin-bottom:0">Harga menu dan fee jastip disimpan sebagai snapshot order.</p>
    </section>
  `,
});

const trackVerifyBody = phoneFrames([
  {
    id: 'track-resi',
    label: '/track · Lacak dengan nomor resi',
    body: `${sfInnerTopbar({ title: 'Lacak Order', back: 'storefront-catalog.html', backLabel: 'Kembali ke katalog' })}
      <div class="sf-wrap">
        <div class="mt-3">
          <h1 class="card-title" style="font-size:20px">Lacak pesanan</h1>
          <p class="small muted">Masukkan nomor resi dan nomor HP/WhatsApp yang dipakai saat order.</p>
        </div>
        <div class="stack mt-4">
          <div class="field">
            <label class="label" for="track-resi-input">Nomor resi</label>
            <input class="input mono" id="track-resi-input" placeholder="JST-YYYYMMDD-XXXXXX" value="${sample.order.resi}">
          </div>
          <div class="field">
            <label class="label" for="track-phone-input">Nomor HP/WhatsApp</label>
            <input class="input" id="track-phone-input" inputmode="tel" placeholder="0812-3456-7890" value="${sample.customer.phone}">
            <span class="helper">Tanpa OTP di MVP. Percobaan dibatasi untuk keamanan.</span>
          </div>
          <button class="btn primary lg block" type="button">Lacak Order</button>
        </div>
        <div class="callout neutral mt-4">
          ${icon('info', 18)}
          <div><strong>Punya link unik dari Admin?</strong><span>Buka link tersebut. Anda tetap diminta nomor HP/WhatsApp sebelum data order tampil.</span></div>
        </div>
      </div>`,
  },
  {
    id: 'track-token',
    label: '/track/[trackingToken] · Verifikasi nomor HP',
    body: `${sfInnerTopbar({ title: 'Verifikasi Nomor HP', back: 'storefront-catalog.html', backLabel: 'Kembali ke katalog' })}
      <div class="sf-wrap">
        <div class="mt-3">
          <h1 class="card-title" style="font-size:20px">Link tracking dikenali</h1>
          <p class="small muted">Masukkan nomor HP/WhatsApp yang sesuai dengan order untuk melihat status, receipt, dan bukti pembelian.</p>
        </div>
        <div class="stack mt-4">
          <div class="field">
            <label class="label" for="track-token-phone">Nomor HP/WhatsApp</label>
            <input class="input" id="track-token-phone" inputmode="tel" placeholder="0812-3456-7890">
          </div>
          <button class="btn primary lg block" type="button">Lihat Status Order</button>
        </div>
        ${callout('info', 'Hanya untuk order ini.', 'Link dan nomor HP tidak membuka order lain atau data tenant lain.')}
      </div>`,
  },
]);

const trackDetailBody = phoneFrames([
  {
    id: 'track-completed',
    label: '/track/[trackingToken] · Status Selesai',
    body: `${sfInnerTopbar({ title: 'Tracking Order', back: 'storefront-catalog.html', backLabel: 'Kembali ke katalog' })}
      <div class="sf-wrap">
        <div class="between wrap mt-3">
          <div>
            <span class="mono">${sample.order.number}</span>
            <h1 class="card-title" style="font-size:20px;margin:4px 0 0">Pesanan Anda</h1>
            <span class="small muted">Resi ${sample.order.resi}</span>
          </div>
          ${statusBadge('COMPLETED')}
        </div>

        <section class="card mt-4">
          <h2 class="card-title">Timeline</h2>
          ${timeline([
            { time: '30 Des 2026, 14.05', title: 'Order dibuat', state: 'done' },
            { time: '30 Des 2026, 14.18', title: 'Pembayaran diverifikasi', note: 'Receipt dan resi terbit.', state: 'done' },
            { time: '30 Des 2026, 14.25', title: 'Siap diproses', state: 'done' },
            { time: '30 Des 2026, 14.40', title: 'Diproses', note: 'Pelaksana membeli pesanan.', state: 'done' },
            { time: '30 Des 2026, 15.05', title: 'Bukti pembelian diunggah', state: 'done' },
            { time: '30 Des 2026, 15.20', title: 'Selesai', note: 'Dikonfirmasi Admin Jastiper.', state: 'current' },
          ])}
        </section>

        <section class="card mt-4">
          <div class="between">
            <h2 class="card-title" style="margin:0">Receipt</h2>
            <span class="mono">${sample.order.receipt}</span>
          </div>
          <img class="receipt-preview mt-3" src="receipt-sample.png" width="720" height="830" alt="Receipt order ${sample.order.number}">
          <a class="btn primary block mt-3" href="receipt-sample.png" download>${icon('download', 18)}<span>Unduh receipt (PNG)</span></a>
        </section>

        <section class="card mt-4">
          <h2 class="card-title">Bukti pembelian</h2>
          <div class="proof-grid">
            <div class="proof">[Placeholder foto struk Toko 1]</div>
            <div class="proof">[Placeholder foto struk Toko 2]</div>
          </div>
          ${callout('warning', 'Privasi', 'Bukti pembelian hanya untuk order ini. Jangan bagikan gambar atau data order orang lain.', 'shield')}
        </section>

        <section class="card mt-4">
          <h2 class="card-title">Rincian tagihan</h2>
          ${summaryBox()}
          <p class="small muted mt-2" style="margin-bottom:0">Harga menu dan fee jastip dipisahkan. Tidak ada ongkir atau pajak di MVP.</p>
        </section>
      </div>`,
  },
  {
    id: 'track-failed',
    label: '/track/[trackingToken] · Status Gagal/Kadaluarsa',
    body: `${sfInnerTopbar({ title: 'Tracking Order', back: 'storefront-catalog.html', backLabel: 'Kembali ke katalog' })}
      <div class="sf-wrap">
        <div class="between wrap mt-3">
          <div>
            <span class="mono">ORD-20261230-000089</span>
            <h1 class="card-title" style="font-size:20px;margin:4px 0 0">Pesanan Anda</h1>
          </div>
          ${statusBadge('FAILED_EXPIRED')}
        </div>
        ${callout('danger', 'Order ditandai Gagal/Kadaluarsa.', 'Alasan dari Admin Jastiper: stok menu tidak tersedia dan tidak ada pengganti. Hubungi Admin untuk tindak lanjut. Refund di luar sistem.', 'alert')}
        <section class="card mt-4">
          <h2 class="card-title">Timeline</h2>
          ${timeline([
            { time: '30 Des 2026, 10.12', title: 'Order dibuat', state: 'done' },
            { time: '30 Des 2026, 10.30', title: 'Pembayaran diverifikasi', state: 'done' },
            { time: '30 Des 2026, 11.00', title: 'Gagal/Kadaluarsa', note: 'Stok menu habis.', state: 'current' },
          ])}
        </section>
        <div class="card mt-4">
          ${kvList([
            ['Nomor order', 'ORD-20261230-000089'],
            ['Kontak Admin', `<a href="https://wa.me/6281234567890">${sample.tenant.phone}</a>`],
          ])}
        </div>
      </div>`,
  },
]);

const accountBody = phoneFrames([
  {
    id: 'login',
    label: '/account/login · Masuk akun customer',
    body: `${sfInnerTopbar({ title: 'Masuk Akun', back: 'storefront-catalog.html', backLabel: 'Kembali ke katalog' })}
      <div class="sf-wrap">
        <h1 class="card-title mt-3" style="font-size:20px">Masuk ke Dapur Jajan Bandung</h1>
        <p class="small muted">Akun hanya berlaku di storefront tenant ini.</p>
        <form class="form-grid mt-4" action="#" method="post">
          <div class="field">
            <label class="label" for="login-identifier">Nomor HP/WhatsApp atau email</label>
            <input class="input" id="login-identifier" autocomplete="username" placeholder="0812-3456-7890">
          </div>
          <div class="field">
            <label class="label" for="login-password">Password</label>
            <input class="input" id="login-password" type="password" autocomplete="current-password" placeholder="Password">
          </div>
          <button class="btn primary lg block" type="button">Masuk</button>
        </form>
        <p class="small muted mt-3">Belum punya akun? <a href="#register">Daftar akun tenant</a></p>
        <a class="btn ghost block" href="storefront-catalog.html">Lanjut sebagai tamu</a>
      </div>`,
  },
  {
    id: 'register',
    label: '/account/register · Buat akun customer',
    body: `${sfInnerTopbar({ title: 'Buat Akun', back: 'storefront-catalog.html', backLabel: 'Kembali ke katalog' })}
      <div class="sf-wrap">
        <h1 class="card-title mt-3" style="font-size:20px">Buat akun customer</h1>
        <p class="small muted">Opsional. Guest checkout tetap bisa tanpa akun.</p>
        <form class="form-grid mt-4" action="#" method="post">
          <div class="field">
            <label class="label" for="register-name">Nama lengkap</label>
            <input class="input" id="register-name" autocomplete="name" placeholder="Nama lengkap">
          </div>
          <div class="field">
            <label class="label" for="register-phone">Nomor HP/WhatsApp</label>
            <input class="input" id="register-phone" inputmode="tel" autocomplete="tel" placeholder="0812-3456-7890">
          </div>
          <div class="field">
            <label class="label" for="register-email">Email (opsional)</label>
            <input class="input" id="register-email" type="email" autocomplete="email" placeholder="nama@email.com">
          </div>
          <div class="field">
            <label class="label" for="register-password">Password</label>
            <input class="input" id="register-password" type="password" autocomplete="new-password" placeholder="Minimal 8 karakter">
          </div>
          <button class="btn primary lg block" type="button">Daftar</button>
        </form>
        <p class="small muted mt-3">Sudah punya akun? <a href="#login">Masuk</a></p>
      </div>`,
  },
]);

const accountOrdersBody = phoneFrames([
  {
    id: 'account-orders-list',
    label: '/account/orders · Riwayat order customer',
    body: `${sfInnerTopbar({ title: 'Riwayat Order', back: 'storefront-catalog.html', backLabel: 'Kembali ke katalog' })}
      <div class="sf-wrap">
        <div class="chips mt-3" role="group" aria-label="Filter riwayat">
          <button class="chip is-active" type="button">Semua</button>
          <button class="chip" type="button">Aktif</button>
          <button class="chip" type="button">Selesai</button>
        </div>
        <a class="order-card mt-2" href="storefront-account-orders.html#account-order-detail">
          <div class="order-card-top">
            <div><h3 class="mono">${sample.order.number}</h3><span class="small muted">30 Des 2026, 14.05 WIB</span></div>
            ${statusBadge('PAYMENT_VERIFIED')}
          </div>
          <div class="order-card-meta">
            <span>2 menu · 3 item</span>
            <span>Total tagihan <strong>${money(sample.order.total)}</strong></span>
          </div>
          <div class="order-card-foot">
            <span class="small muted">Resi ${sample.order.resi}</span>
            <span class="small" style="color:var(--accent-ink);font-weight:700">Lihat detail</span>
          </div>
        </a>
        <a class="order-card" href="storefront-order-waiting.html">
          <div class="order-card-top">
            <div><h3 class="mono">ORD-20261229-000118</h3><span class="small muted">29 Des 2026, 19.40 WIB</span></div>
            ${statusBadge('WAITING_PAYMENT')}
          </div>
          <div class="order-card-meta">
            <span>1 menu · 2 item</span>
            <span>Total tagihan <strong>Rp50.000</strong></span>
          </div>
          <div class="order-card-foot">
            <span class="small muted">Menunggu pembayaran</span>
            <span class="small" style="color:var(--accent-ink);font-weight:700">Buka order</span>
          </div>
        </a>
        <a class="order-card" href="storefront-track-detail.html">
          <div class="order-card-top">
            <div><h3 class="mono">ORD-20261220-000101</h3><span class="small muted">20 Des 2026, 11.10 WIB</span></div>
            ${statusBadge('COMPLETED')}
          </div>
          <div class="order-card-meta">
            <span>2 menu · 2 item</span>
            <span>Total tagihan <strong>Rp60.000</strong></span>
          </div>
          <div class="order-card-foot">
            <span class="small muted">Selesai</span>
            <span class="small" style="color:var(--accent-ink);font-weight:700">Lihat tracking</span>
          </div>
        </a>
        <p class="small muted mt-3">Order guest sebelum akun dibuat tidak otomatis muncul di riwayat.</p>
      </div>`,
  },
  {
    id: 'account-order-detail',
    label: '/account/orders/[id] · Detail order customer',
    body: `${sfInnerTopbar({ title: 'Detail Order', back: 'storefront-account-orders.html', backLabel: 'Kembali ke riwayat' })}
      <div class="sf-wrap">
        <div class="between wrap mt-3">
          <div>
            <span class="mono">${sample.order.number}</span>
            <h1 class="card-title" style="font-size:20px;margin:4px 0 0">Menunggu proses</h1>
          </div>
          ${statusBadge('PAYMENT_VERIFIED')}
        </div>
        <section class="card mt-4">
          <h2 class="card-title">Item order</h2>
          ${orderItemsTable(sample.order.items)}
          <hr class="divider">
          ${summaryBox()}
        </section>
        <section class="card mt-4">
          <h2 class="card-title">Tracking</h2>
          <p class="small muted">Receipt dan resi sudah terbit. Buka halaman tracking untuk timeline dan bukti pembelian.</p>
          <a class="btn primary block" href="storefront-track-detail.html">Buka tracking order</a>
          <a class="btn ghost block mt-2" href="receipt-sample.png" download>${icon('download', 18)}<span>Unduh receipt (PNG)</span></a>
        </section>
      </div>`,
  },
]);

const statesBody = phoneFrames([
  {
    id: 'state-empty-catalog',
    label: 'State: etalase kosong',
    body: `${sfBrandTopbar()}
      <div class="sf-wrap">
        <div class="sf-hero">
          <h1 style="font-size:26px">Dapur Jajan Bandung</h1>
          <p>Etalase belum berisi menu.</p>
        </div>
        <div class="card" style="text-align:center;padding:24px">
          <div class="brand-mark" style="margin:0 auto 12px" aria-hidden="true">${icon('box', 22)}</div>
          <h2 class="card-title">Belum ada menu di etalase</h2>
          <p class="small muted">Admin Jastiper belum menambahkan menu ke storefront ini. Coba lagi nanti.</p>
        </div>
      </div>`,
  },
  {
    id: 'state-no-qris',
    label: 'State: QRIS belum aktif (pemesanan ditutup)',
    body: `${sfBrandTopbar()}
      <div class="sf-wrap">
        <div class="sf-hero">
          <h1 style="font-size:26px">Dapur Jajan Bandung</h1>
          <p>Katalog tetap bisa dilihat, pemesanan belum dibuka.</p>
        </div>
        ${callout('warning', 'Pemesanan belum dibuka.', 'Tenant belum memiliki QRIS aktif. Hubungi Admin Jastiper untuk informasi kapan order dibuka.', 'alert')}
        <div class="menu-grid mt-4">
          <article class="menu-card">
            <div class="menu-media">[Placeholder foto menu: Seblak Jeletot]</div>
            <div class="menu-card-body">
              <span class="store-label">Seblak Bu Rini</span>
              <h3>Seblak Jeletot</h3>
              <div class="price-split">
                <div class="price-line"><span>Harga menu</span><strong>Rp20.000</strong></div>
                <div class="price-line"><span>Fee jastip per unit</span><strong>Rp5.000</strong></div>
              </div>
              <button class="btn secondary sm block" type="button" disabled>Pemesanan ditutup</button>
            </div>
          </article>
        </div>
      </div>`,
  },
  {
    id: 'state-empty-cart',
    label: 'State: keranjang kosong',
    body: `${sfInnerTopbar({ title: 'Keranjang', back: 'storefront-catalog.html', backLabel: 'Kembali ke katalog' })}
      <div class="sf-wrap">
        <div class="card mt-4" style="text-align:center;padding:28px 16px">
          <div class="brand-mark" style="margin:0 auto 12px" aria-hidden="true">${icon('cart', 22)}</div>
          <h2 class="card-title">Keranjang masih kosong</h2>
          <p class="small muted">Pilih menu dari etalase lalu tambahkan ke keranjang.</p>
          <a class="btn primary" href="storefront-catalog.html">Kembali ke katalog</a>
        </div>
      </div>`,
  },
  {
    id: 'state-error-loading',
    label: 'State: loading dan gagal memuat',
    body: `${sfBrandTopbar()}
      <div class="sf-wrap">
        <section class="mt-3" aria-busy="true">
          <p class="small muted">Memuat katalog...</p>
          <div class="stack">
            <div class="skeleton block"></div>
            <div class="skeleton" style="width:70%"></div>
            <div class="skeleton" style="width:45%"></div>
            <div class="skeleton block"></div>
          </div>
        </section>
        <div class="callout danger mt-4">
          ${icon('alert', 18)}
          <div><strong>Gagal memuat katalog.</strong><span>Periksa koneksi internet, lalu coba lagi.</span></div>
        </div>
        <button class="btn secondary block mt-3" type="button">${icon('refresh', 18)}<span>Coba lagi</span></button>
      </div>`,
  },
  {
    id: 'state-tenant-unavailable',
    label: 'State: tenant/domain tidak tersedia (404)',
    body: `<div class="sf-wrap">
      <div class="card mt-6" style="text-align:center;padding:28px 16px">
        <div class="brand-mark" style="margin:0 auto 12px" aria-hidden="true">${icon('store', 22)}</div>
        <h1 class="card-title" style="font-size:20px">Storefront tidak tersedia</h1>
        <p class="small muted">Alamat ini tidak terdaftar atau tenant sedang dinonaktifkan. Tidak ada data tenant lain yang ditampilkan.</p>
      </div>
    </div>`,
  },
  {
    id: 'state-payment-rejected',
    label: 'State: bukti bayar ditolak',
    body: `${sfInnerTopbar({ title: 'Order', back: 'storefront-catalog.html', backLabel: 'Kembali ke katalog' })}
      <div class="sf-wrap">
        <div class="between wrap mt-3">
          <div><span class="mono">${sample.order.number}</span><h1 class="card-title" style="font-size:20px;margin:4px 0 0">Menunggu Pembayaran</h1></div>
          ${statusBadge('WAITING_PAYMENT')}
        </div>
        ${callout('danger', 'Bukti bayar ditolak.', 'Alasan: nominal transfer tidak sesuai total tagihan Rp80.000. Unggah bukti bayar baru.', 'alert')}
        <div class="card mt-4">
          <h2 class="card-title">Kirim ulang bukti bayar</h2>
          <label class="upload-box" for="reupload-file">
            ${icon('camera', 24)}
            <strong>Pilih ulang gambar bukti bayar</strong>
            <span class="small muted">JPG, PNG, WebP, atau PDF, maks 5 MB</span>
            <input class="sr-only" id="reupload-file" type="file" accept="image/*,application/pdf">
          </label>
          <div class="field mt-3">
            <label class="label" for="reupload-sender">Nama pengirim</label>
            <input class="input" id="reupload-sender" value="Rani Puspita">
          </div>
          <button class="btn primary block mt-3" type="button">Kirim Ulang Bukti Bayar</button>
        </div>
      </div>`,
  },
]);

export const storefrontPages = [
  {
    file: 'storefront-catalog.html',
    html: pageDoc({
      title: 'Storefront · Katalog tenant',
      route: 'https://dapurjajan.jastip.example/',
      role: 'Customer / Guest',
      body: catalogBody,
    }),
  },
  {
    file: 'storefront-cart.html',
    html: pageDoc({
      title: 'Storefront · Keranjang',
      route: 'https://dapurjajan.jastip.example/cart',
      role: 'Customer / Guest',
      body: cartPageBody,
    }),
  },
  {
    file: 'storefront-checkout.html',
    html: pageDoc({
      title: 'Storefront · Checkout',
      route: 'https://dapurjajan.jastip.example/checkout',
      role: 'Customer / Guest',
      body: checkoutBody,
    }),
  },
  {
    file: 'storefront-order-waiting.html',
    html: pageDoc({
      title: 'Storefront · Order menunggu pembayaran',
      route: 'https://dapurjajan.jastip.example/order/[accessToken]',
      role: 'Customer / Guest',
      body: orderWaitingBody,
    }),
  },
  {
    file: 'storefront-order-verified.html',
    html: pageDoc({
      title: 'Storefront · Order pembayaran diverifikasi',
      route: 'https://dapurjajan.jastip.example/order/[accessToken]',
      role: 'Customer / Guest',
      body: orderVerifiedBody,
    }),
  },
  {
    file: 'storefront-track-verify.html',
    html: pageDoc({
      title: 'Storefront · Tracking verify',
      route: 'https://dapurjajan.jastip.example/track and /track/[trackingToken]',
      role: 'Customer / Guest',
      body: trackVerifyBody,
    }),
  },
  {
    file: 'storefront-track-detail.html',
    html: pageDoc({
      title: 'Storefront · Tracking detail',
      route: 'https://dapurjajan.jastip.example/track/[trackingToken]',
      role: 'Customer / Guest',
      body: trackDetailBody,
    }),
  },
  {
    file: 'storefront-account.html',
    html: pageDoc({
      title: 'Storefront · Akun customer',
      route: 'https://dapurjajan.jastip.example/account/login and /account/register',
      role: 'Customer',
      body: accountBody,
    }),
  },
  {
    file: 'storefront-account-orders.html',
    html: pageDoc({
      title: 'Storefront · Riwayat order customer',
      route: 'https://dapurjajan.jastip.example/account/orders',
      role: 'Customer',
      body: accountOrdersBody,
    }),
  },
  {
    file: 'storefront-states.html',
    html: pageDoc({
      title: 'Storefront · State kosong, loading, error',
      route: '/ empty, loading, error, 404, QRIS inactive, payment rejected',
      role: 'Customer / Guest',
      body: statesBody,
    }),
  },
];
