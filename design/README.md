# Desain Konsep Baru: Platform Jastip Multi-Tenant White-Label

**Status**: Draft desain konsep baru, menunggu review Bos
**Tanggal**: 2026-12-30
**Pemilik**: designer
**Induk**: [`PRD.md`](../PRD.md), [`docs/PAGES.md`](../docs/PAGES.md)
**Sistem desain**: [`DESIGN.md`](../DESIGN.md)

Semua artefak di folder ini adalah desain konsep baru untuk platform jastip
white-label. Desain dan artefak konsep lama POS resto tidak dipakai ulang.

## 1. Isi Folder

| Path | Isi |
|---|---|
| `DESIGN.md` (root repo) | Arah desain, token warna, tipografi, spacing, radius, elevasi, komponen, shell per peran, aksesibilitas, dan asumsi |
| `packages/ui/src/design-system/tokens.css` | CSS custom properties untuk `data-surface="storefront"` dan `data-surface="backoffice"` |
| `packages/ui/src/design-system/tokens.ts` | Token TypeScript, label status, dan `resolveTenantBrand()` untuk warna tenant |
| `design/mockups/index.html` | Galeri semua layar |
| `design/mockups/design-system.html` | Spesimen token, tipografi, tombol, form, status, dan contoh pemisahan harga |
| `design/mockups/receipt-template.html` | Template receipt acuan 720px |
| `design/mockups/receipt-sample.png` | Pratinjau receipt PNG (720x830) yang dipakai di mockup order dan tracking |
| `design/mockups/mockup.css` | Stylesheet presentasi mockup, termasuk aturan mobile-first dan table reflow |
| `design/tools/build-mockups.mjs` | Generator HTML statis dan galeri |
| `design/tools/render-receipt.mjs` | Render `receipt-sample.png` dari template |
| `design/check.mjs` | Pemeriksaan kontras AA, sinkronisasi token, link/anchor, ukuran target sentuh, overflow mobile/desktop, dan error console |

File font WOFF2 lokal (Plus Jakarta Sans, JetBrains Mono) dan lisensi OFL ada di
`design/mockups/fonts/`. Mockup tetap dapat diperiksa tanpa koneksi internet.

## 2. Cara Memeriksa

```bash
# buka galeri
xdg-open design/mockups/index.html
# atau buka file langsung di browser

# bangun ulang HTML statis setelah mengubah generator
node design/tools/build-mockups.mjs

# render ulang receipt PNG
node design/tools/render-receipt.mjs

# cek kontras, token, link, overflow mobile 390px, dan desktop 1280px
node design/check.mjs
```

Catatan:

- Semua angka, nama, nomor order, dan alamat di mockup adalah **data contoh**
  yang ditandai di bilah atas setiap file. Bukan data nyata dan bukan klaim
  statistik.
- Gambar menu, bukti bayar, bukti pembelian, logo, dan QRIS memakai placeholder
  yang jelas. Logo tenant memakai monogram inisial.
- Mockup adalah HTML statis tanpa JavaScript. Tombol yang di aplikasi membuka
  dialog atau mengirim form ditampilkan sebagai state visual; navigasi utama dan
  dialog state ditautkan ke file mockup yang sesuai. Pemeriksaan klik-through
  penuh baru bisa dilakukan setelah aplikasi diimplementasikan.
- Flow utama yang dapat diklik antar file: katalog ke keranjang ke checkout ke
  order menunggu pembayaran; order terverifikasi ke tracking; admin ke detail
  order dan dialog aksi; Re-Jastiper ke pool dan detail; Super Admin ke detail
  tenant dan monitoring.

## 3. Katalog dan Traceability Layar

### 3.1 Storefront Customer (mobile-first)

| File | Route | User story PRD | Bagian PAGES | Acceptance / isi kunci |
|---|---|---|---|---|
| `storefront-catalog.html` | `/` | C-01, C-02, C-03, C-04 | 2.1 | Brand tenant, pencarian, filter Toko, grup menu per Toko dan menu custom, harga menu dan fee jastip terpisah di setiap kartu, bar keranjang sticky, catatan total dihitung ulang server |
| `storefront-cart.html` | `/cart` | C-04 | 2.2 | Daftar item dengan harga menu dan fee jastip per unit terpisah, ubah jumlah, hapus, ringkasan subtotal menu / total fee / total tagihan |
| `storefront-checkout.html` | `/checkout` | C-05, C-06 | 2.3 | Guest checkout (nama, HP/WA, catatan), tautan akun opsional, pencegahan double submit, total server-side |
| `storefront-order-waiting.html` | `/order/[accessToken]` | C-07, C-08, C-09 | 2.4 | Status Menunggu Pembayaran, QRIS statis snapshot order, instruksi, unduh QRIS, unggah bukti bayar + nama pengirim, status payment terakhir |
| `storefront-order-verified.html` | `/order/[accessToken]` | C-10 | 2.4 | Receipt PNG dan nomor resi, tombol unduh PNG, tautan tracking, timeline, ringkasan tagihan |
| `storefront-track-verify.html` | `/track`, `/track/[trackingToken]` | C-11, C-12, C-13; A-02 | 2.5 | Form nomor resi + HP/WA dan form token tracking + HP; pesan rate limit dan data tidak bocor ada di `storefront-states.html` |
| `storefront-track-detail.html` | `/track/[trackingToken]` | C-11, C-12, C-13; A-07 | 2.5 | Timeline, receipt PNG, resi, bukti pembelian hanya milik order ini dengan peringatan privasi, state Gagal/Kadaluarsa dengan alasan |
| `storefront-account.html` | `/account/login`, `/account/register` | C-06; A-05 | 2.6 | Login dan daftar akun customer per tenant; tautan tamu tetap tersedia |
| `storefront-account-orders.html` | `/account/orders`, `/account/orders/[id]` | C-06 | 2.6 | Riwayat order milik customer dan detail order; catatan order guest tidak otomatis masuk |
| `storefront-states.html` | State storefront | C-01, C-03, C-09, C-11 | 2.1-2.5 | Etalase kosong, QRIS belum aktif, keranjang kosong, loading, gagal memuat, tenant tidak tersedia (404), bukti bayar ditolak + unggah ulang |
| `receipt-template.html`, `receipt-sample.png` | Receipt | A-04, AJ-09, C-10 | 2.4, 4.3 | Kanvas 720px, item dengan harga menu dan fee per unit terpisah, total terpisah, payment QRIS, resi, status verifikasi |

### 3.2 Auth Backoffice

| File | Route | User story | Bagian PAGES | Acceptance / isi kunci |
|---|---|---|---|---|
| `backoffice-login.html` | `/login` | Aturan akun PRD §2 | 3.1 | Email + password, tanpa error sebelum submit, catatan tidak ada registrasi publik staff |
| `select-tenant.html` | `/select-tenant` | RJ-01, RJ-02 | 3.2 | Daftar membership aktif, peran, slug, pilih tenant aktif; dipakai Re-Jastiper multi-tenant |

### 3.3 Admin Jastiper

| File | Route | User story PRD | Bagian PAGES | Acceptance / isi kunci |
|---|---|---|---|---|
| `admin-dashboard.html` | `/admin/dashboard` | AJ-01, AJ-07, AJ-16 | 4.1 | Antrean kerja berdasarkan tindakan (verifikasi bayar, cek bukti pembelian, siap diproses, menunggu pembayaran dengan umur, sedang diproses), kesiapan QRIS/etalase/fee/pool |
| `admin-orders.html` | `/admin/orders` | AJ-07 | 4.2 | Filter status, tanggal, pencarian; kartu order dengan nomor, customer, total, status, pelaksana, resi; pagination |
| `admin-order-waiting.html` | `/admin/orders/[id]` | AJ-08, AJ-09 | 4.3 | State `WAITING_PAYMENT`: payment `SUBMITTED`, bukti bayar, nama pengirim, nominal, riwayat percobaan, tombol verifikasi dan tolak; receipt/resi belum terbit |
| `admin-order-fulfillment.html` | `/admin/orders/[id]` | AJ-10, AJ-11, AJ-16 | 4.3 | State `READY_TO_PROCESS`: receipt/resi terbit, Proses Sendiri dan Assign ke Re-Jastiper; catatan izin assign |
| `admin-order-progress.html` | `/admin/orders/[id]` | AJ-12 | 4.3 | State `IN_PROCESS` dengan assignment `SELF`, form unggah bukti pembelian, peringatan privasi |
| `admin-order-proof.html` | `/admin/orders/[id]` | AJ-13 | 4.3 | State `PURCHASE_PROOF_UPLOADED`: bukti pembelian, tanda tampil di tracking, Tandai Selesai, unggah bukti tambahan |
| `admin-dialogs.html` | State dialog | AJ-08, AJ-11, AJ-13, AJ-14 | 4.3 | Dialog verifikasi, tolak bukti bayar (alasan wajib), Gagal/Kadaluarsa (alasan wajib), assign Re-Jastiper, Tandai Selesai |
| `admin-menus.html` | `/admin/menus` | AJ-04 | 4.4 | Tab Etalase Tenant: harga katalog dan fee jastip terpisah, ketersediaan, urutan, keluarkan dari etalase |
| `admin-menus-global.html` | `/admin/menus` | AJ-04 | 4.4 | Tab Katalog Global: pencarian/filter, Tambahkan ke Etalase, harga global baca saja |
| `admin-menus-custom.html` | `/admin/menus` | AJ-05 | 4.4 | Tab Menu Custom: daftar, tambah menu custom terkait Toko atau berdiri sendiri, validasi nama dan harga |
| `admin-rejastipers.html` | `/admin/rejastipers` | AJ-15, AJ-18, A-06 | 4.5 | Daftar Re-Jastiper, assignment aktif, suspend/hapus ditolak bila assignment aktif, form undang/tambah akun baru atau yang sudah ada, kredensial diserahkan langsung |
| `admin-qris.html` | `/admin/qris` | AJ-06 | 4.6 | QRIS aktif, ganti QRIS, catatan snapshot order lama, riwayat dan Aktifkan Kembali, tanpa generate QRIS otomatis |
| `admin-settings.html` | `/admin/settings` | AJ-02, AJ-03, AJ-16 | 4.7 | Profil/branding, warna tenant, kontak WA, fee jastip flat per unit dengan contoh hitung, switch assign manual dan pool klaim, subdomain read-only |
| `admin-reports.html` | `/admin/reports` (asumsi) | AJ-17 (Lanjutan) | Di luar §7, lihat D-01 | Laporan order selesai dan performa Re-Jastiper; ditandai asumsi desain, bukan route final |

### 3.4 Re-Jastiper

| File | Route | User story PRD | Bagian PAGES | Acceptance / isi kunci |
|---|---|---|---|---|
| `rejastiper-dashboard.html` | `/rejastiper/dashboard` | RJ-01, RJ-02, RJ-03 | 5.1 | Tenant aktif, tombol Pindah Tenant, ringkasan pool/aktif/selesai, info pool aktif, pintasan |
| `rejastiper-pool.html` | `/rejastiper/pool` | RJ-04, RJ-05 | 5.2 | Kartu pool tanpa nama/nomor HP customer sebelum klaim, ringkasan item dan catatan, waktu masuk pool, Klaim Order, state 409 |
| `rejastiper-orders.html` | `/rejastiper/orders` | RJ-06, RJ-09 | 5.3 | Order yang di-assign/diklaim di tenant aktif, filter Aktif/Riwayat, status, resi |
| `rejastiper-order-detail.html` | `/rejastiper/orders/[id]` | RJ-07, RJ-10 | 5.4 | State `READY_TO_PROCESS`: kontak customer setelah klaim, tombol Mulai Proses, tanpa aksi verifikasi/Selesai/Gagal |
| `rejastiper-order-upload.html` | `/rejastiper/orders/[id]` | RJ-08, RJ-09, RJ-10 | 5.4 | State `IN_PROCESS`: form unggah bukti pembelian, peringatan privasi, status berubah ke Bukti Pembelian Diunggah, tanpa aksi Admin |
| `rejastiper-order-completed.html` | `/rejastiper/orders/[id]` | RJ-09, RJ-10 | 5.4 | State `COMPLETED`: status terminal hanya lihat, bukti pembelian, receipt/resi, tanpa aksi ubah status |

### 3.5 Super Admin

| File | Route | User story PRD | Bagian PAGES | Acceptance / isi kunci |
|---|---|---|---|---|
| `super-admin-dashboard.html` | `/super-admin/dashboard` | SA-08, SA-09 | 6.1 | Jumlah tenant aktif/suspended, Toko global, menu global, order per status lintas tenant, tenant terbaru |
| `super-admin-tenants.html` | `/super-admin/tenants` | SA-01, SA-02 | 6.2 | Daftar tenant, subdomain, status, Admin Jastiper, order, QRIS aktif; form Buat Tenant dan pembuatan subdomain platform |
| `super-admin-tenant-detail.html` | `/super-admin/tenants/[id]` | SA-03, SA-07 | 6.3 | Profil, domain utama dan custom, anggota/membership (termasuk batas satu Admin Jastiper aktif), metadata QRIS, ringkasan monitoring |
| `super-admin-domains.html` | `/super-admin/domains` | SA-03, SA-11 | 6.4 | Daftar domain, tipe, domain utama, status; custom domain ditandai belum tersedia di MVP |
| `super-admin-stores.html` | `/super-admin/stores` | SA-04 | 6.5 | Toko global, tambah/ubah, nonaktifkan, info dampak ke storefront |
| `super-admin-catalog.html` | `/super-admin/catalog` | SA-05 | 6.6 | Menu global, filter Toko/kategori/status, tambah/ubah, harga katalog, catatan snapshot order lama |
| `super-admin-users.html` | `/super-admin/users` | SA-06, SA-07 | 6.7 | Akun staff, buat akun, platform role, status, jumlah membership, tanpa password hash; kelola membership lewat detail tenant |
| `super-admin-monitoring.html` | `/super-admin/monitoring` | SA-08, SA-09, SA-10 | 6.8 | Banner read-only, filter tenant/status/tanggal/pencarian, tabel order lintas tenant, tanpa bukti file dan tanpa aksi tulis |
| `super-admin-monitoring-order.html` | `/super-admin/monitoring/orders/[id]` | SA-10 | 6.8 | Detail order read-only: item, status, timeline, metadata payment/receipt/resi, tanpa file bukti dan tanpa aksi ubah status |

### 3.6 Design system

| File | Isi | Trace |
|---|---|---|
| `design-system.html` | Token, tipografi, tombol, form, status, contoh pemisahan harga, motif NOTA | `DESIGN.md` §2-§6 |
| `index.html` | Galeri semua layar | Dokumen ini |

## 4. Cakupan State

| State | Dimana ditampilkan |
|---|---|
| Kosong dan aksi berikutnya | `storefront-states.html` (etalase kosong, keranjang kosong); state kosong di komponen receipt/resi dan bukti pembelian di halaman admin |
| Loading | `storefront-states.html`, label "Memuat katalog..." dengan `aria-busy` |
| Galat dengan tombol coba lagi | `storefront-states.html`; pesan galat server 400/403/404/409 dijelaskan di `DESIGN.md` §8 dan `admin-dialogs.html` |
| QRIS belum aktif | `storefront-states.html`; catatan kesiapan di `admin-dashboard.html` |
| Bukti bayar ditolak dan unggah ulang | `storefront-states.html`; alasan di `admin-dialogs.html#reject` |
| Gagal/Kadaluarsa dengan alasan | `storefront-track-detail.html` (frame kedua); `admin-dialogs.html#fail` |
| tenant/domain tidak tersedia | `storefront-states.html` |
| Kalah klaim pool (409) | `rejastiper-pool.html` |
| Dialog konfirmasi dan alasan wajib | `admin-dialogs.html` |
| Super Admin read-only | `super-admin-monitoring.html`, `super-admin-monitoring-order.html` |

## 5. Aturan Visual yang Wajib Dijaga Implementasi

- `harga menu` dan `fee jastip` selalu tampil sebagai dua baris terpisah di kartu
  menu, keranjang, checkout, detail order, receipt, dan tracking. Jangan pernah
  menggabungkannya menjadi satu harga.
- Status order selalu memakai label PRD §5 + ikon + nada warna. Warna tidak boleh
  menjadi satu-satunya pembeda.
- Storefront memakai `data-surface="storefront"`; backoffice memakai
  `data-surface="backoffice"`. Warna brand tenant tidak dipakai di backoffice.
- Warna tenant diolah `resolveTenantBrand()` sebelum dipakai untuk tombol atau
  tautan agar kontras AA terjaga.
- Di bawah 768px, tabel berubah menjadi kartu label-nilai. Halaman tidak boleh
  punya overflow horizontal.
- Target sentuh kontrol minimal 44px, baseline utama 48px. Bar sticky dan bottom
  nav menyisakan ruang aman bawah.
- Tidak ada tautan mati. Data customer di pool Re-Jastiper disamarkan sebelum
  klaim. Bukti bayar dan bukti pembelian tidak pernah tampil di monitoring Super
  Admin.

## 6. Asumsi dan Pertanyaan yang Perlu Dikonfirmasi

| ID | Jenis | Isi | Rekomendasi |
|---|---|---|---|
| D-01 | ASUMSI | Route `/admin/reports` diminta di brief ("laporan"), tetapi belum ada di `docs/PAGES.md` §7. PRD AJ-17 berstatus Lanjutan. | Konfirmasi PM apakah route masuk MVP atau ditunda. Mockup sudah ditandai asumsi. |
| D-02 | ASUMSI | Storefront memakai header ringkas + bar keranjang sticky, tanpa bottom tab bar. | Setujui; menghindari bentrok dengan CTA checkout dan bar keranjang. |
| D-03 | ASUMSI | Tema MVP hanya terang. Belum ada dark mode. | Konfirmasi keputusan produk. Jika dark mode wajib, perlu token permukaan gelap terpisah. |
| D-04 | ASUMSI | `primary_color` tenant diolah `resolveTenantBrand()` agar kontras AA. | Setujui; warna mentah tetap disimpan di tenant. |
| D-05 | ASUMSI | Font Plus Jakarta Sans dan JetBrains Mono dimuat lewat `next/font/google`; mockup memakai WOFF2 lokal OFL. | Setujui. |
| D-06 | ASUMSI | Receipt PNG memakai kanvas acuan 720px dengan tata letak struk. | Selaraskan dengan `PrintReceipt`/`ReceiptPreview` saat implementasi render. |
| D-07 | ASUMSI | Custom domain di Super Admin read-only dan ditandai belum tersedia di MVP. | Mengikuti PRD SA-11 dan API §7.1. |
| D-08 | ASUMSI | Data pool Re-Jastiper hanya ringkasan item, catatan, waktu; tanpa nama/HP/alamat customer. | Default aman; konfirmasi bila tenant butuh info area publik. |
| D-09 | ASUMSI | Laporan performa hanya ringkasan order dan per Re-Jastiper (jika D-01 disetujui). | Scope lanjutan, bukan penghalang MVP. |
| D-10 | KEPUTUSAN | Apakah mockup dan token NOTA disetujui sebagai dasar implementasi `packages/ui` dan storefront/dashboard baru. | Perlu review Bos sebelum programmer mereset UI. |

## 7. Hasil Pemeriksaan Terakhir

Perintah: `node design/check.mjs`.

Hasil yang diharapkan dan sudah dijalankan sebelum commit:

- Kontrak `tokens.ts`: 7 status order, label PRD, 13 pasangan kontras teks/aksi,
  dan `resolveTenantBrand()` untuk 6 input warna lulus.
- `tokens.css`: 17 pasangan kontras permukaan dan 7 pasangan status lulus; border
  kontrol minimal 3:1.
- 44 file HTML mockup diperiksa: doctype, `lang="id"`, title, viewport, tanpa
  script, tanpa zoom lock, gambar memiliki dimensi, semua link dan anchor lokal
  resolve.
- Pemeriksaan Chromium pada 390px dan 1280px untuk 44 halaman: tidak ada overflow
  horizontal, tidak ada gambar rusak, tidak ada error console, target sentuh
  kontrol mobile minimal 44px.
- Tidak ada em dash di dokumen dan artefak desain yang ditulis.

Jika ada perubahan setelah commit ini, jalankan ulang `node design/check.mjs` dan
`node design/tools/render-receipt.mjs`.
