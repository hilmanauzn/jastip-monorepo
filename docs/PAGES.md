# Rancangan Halaman dan Dashboard — Platform Jastip Multi-Tenant White-Label

**Status**: Final v2.1 — disetujui Bos; desain NOTA, laporan MVP, dan dark mode  
**Tanggal**: 2026-12-30  
**Pemilik**: pm / QA  
**Induk**: `PRD.md`

Dokumen ini menjelaskan halaman utama per role. Sistem desain **NOTA**, token,
dan mockup disusun designer; dokumen ini menetapkan struktur halaman, route, dan
requirement tema yang wajib dipenuhi. Konsep lama POS resto sudah dihapus.
Mockup dan implementasi wajib mengikuti keputusan desain D-01..D-09 di `PRD.md`
§11.2, termasuk `/admin/reports` di MVP dan dark mode wajib.

Prinsip umum:

- Mobile-first. Target sentuh minimal 48px. Teks dan kontras memenuhi WCAG AA di
  tema terang maupun gelap.
- Sistem desain NOTA: motif struk, pemisahan tegas harga menu dan fee jastip,
  kode monospaced untuk nomor order/resi/receipt. Lihat §1.1 untuk tema dan token.
- Tidak ada tautan mati. Tidak ada tombol dekoratif tanpa aksi.
- Status order memakai warna dan label konsisten di semua role.
- Tampilkan loading state, empty state, dan error state yang jujur.
- Angka dan total selalu dihitung server. UI hanya menampilkan hasil server atau
  ringkasan yang jelas.
- Tidak ada halaman publik daftar jastiper dan tidak ada fitur pilih jastiper.
- Data pribadi customer hanya tampil ke pihak yang berhak.

---

## 1. Peta Aplikasi dan Host

| Aplikasi | Host | Pengguna |
|---|---|---|
| Storefront | `<slug>.<PLATFORM_BASE_DOMAIN>` | Customer, guest |
| Backoffice | `admin.<PLATFORM_BASE_DOMAIN>` | Admin Jastiper, Re-Jastiper, Super Admin |
| API | `api.<PLATFORM_BASE_DOMAIN>` | Storefront dan backoffice |

Rencana aplikasi di repo:

- `apps/dashboard` menjadi backoffice multi-role.
- `apps/pos` diganti menjadi `apps/storefront` untuk customer.
- Halaman POS resto lama dihapus.

### 1.1 Tema Terang/Gelap dan Token Wajib

D-03: dark mode **wajib di MVP** untuk storefront dan backoffice. Receipt PNG dan
pratinjau receipt tetap memakai satu template terang.

Aturan tema:

- Setiap halaman storefront (`data-surface="storefront"`) dan backoffice
  (`data-surface="backoffice"`) wajib punya token terang dan gelap yang terpisah.
  Dark mode bukan hasil `filter: invert` dan bukan membalik token light.
- Atribut `<html data-theme="light|dark">` dan `color-scheme` wajib disetel.
- Tanpa pilihan tersimpan, tema mengikuti `prefers-color-scheme`. Toggle tema ada
  di header/akun storefront dan topbar backoffice; pilihan manual disimpan di
  `localStorage` dan diterapkan sebelum paint agar tidak ada flash.
- Nama token semantik wajib sama di kedua tema: `--surface-bg`, `--surface-card`,
  `--surface-subtle`, `--surface-border`, `--surface-border-control`,
  `--text-primary`, `--text-secondary`, `--text-muted`, `--text-placeholder`,
  `--accent`, `--accent-hover`, `--accent-contrast`, `--accent-soft`,
  `--accent-ink`, `--focus-ring`, `--nav-bg`, `--nav-border`, token status
  `--status-*`, dan token sidebar backoffice. Nilai dark ditetapkan designer di
  `tokens.css`/`tokens.ts`.
- Kontras wajib AA: teks minimal 4.5:1 (teks besar minimal 3:1), border kontrol
  minimal 3:1, focus ring terlihat minimal 3:1 pada latar tema aktif. Status order
  tetap memakai teks + ikon, bukan warna saja.
- Warna brand tenant mentah disimpan; tampilan memakai turunan
  `resolveTenantBrand()` (D-04). Di tema gelap, token brand punya varian yang
  kontrasnya dihitung terhadap permukaan gelap, bukan terhadap putih.
- Gambar menu, QRIS, bukti bayar, dan bukti pembelian tidak difilter warna tema.
- Toggle tema tidak mengubah data order, receipt, atau pilihan tenant.

---

## 2. Storefront Customer

Mobile-first. Navigasi mengikuti D-02: header ringkas berisi brand, tautan Lacak,
dan Akun; saat keranjang berisi, bar keranjang sticky muncul di bawah layar.
Tidak ada bottom tab bar di storefront. Toggle tema terang/gelap tersedia di
header atau halaman akun.

### 2.1 `/` — Katalog Tenant

Isi:

- Header brand: logo, nama tenant, deskripsi singkat, kontak WhatsApp.
- Pencarian menu.
- Filter Toko dan kategori bila ada.
- Grup menu per Toko atau kategori. Menu custom berdiri sendiri tetap tampil.
- Kartu menu: gambar, nama, deskripsi, harga asli menu dan fee jastip per unit
  ditampilkan terpisah, status ketersediaan. Jangan menggabungkan keduanya menjadi
  satu harga.
- Tombol tambah ke keranjang dengan pemilih jumlah.
- Bar keranjang sticky: jumlah item dan grand total sementara, tombol ke `/cart`.

State:

- Kosong: tenant belum punya menu etalase. Tampil pesan jelas.
- Tenant belum punya QRIS aktif: tampilkan pesan bahwa pemesanan belum dibuka.
- Tenant tidak aktif atau domain tidak dikenal: halaman tidak tersedia 404.
- Gagal memuat: pesan error dengan tombol coba lagi.

### 2.2 `/cart` — Keranjang

Isi:

- Daftar item: nama, Toko, harga satuan menu, fee jastip per unit, jumlah.
  Harga menu dan fee jastip tampil terpisah.
- Ubah jumlah atau hapus item.
- Ringkasan: subtotal menu, total fee jastip, grand total.
- Tombol ke `/checkout`.
- Catatan bahwa total final dihitung ulang server saat order dibuat.

State:

- Keranjang kosong: ajakan kembali ke katalog.

### 2.3 `/checkout` — Checkout

Isi:

- Ringkasan item dan total.
- Form customer: nama wajib, nomor HP/WhatsApp wajib, catatan opsional.
- Bila customer sudah login, nama dan nomor HP terisi dari akun dan order
  terhubung ke `customer_id`.
- Guest checkout tetap bisa tanpa login. Tautan login atau buat akun tersedia
  sebagai opsional.
- Tombol **Buat Order**.
- Setelah sukses, arahkan ke `/order/<accessToken>`.

State:

- Validasi nomor HP dan nama.
- Bila QRIS belum aktif atau ada item tidak tersedia, server menolak dan UI
  menampilkan alasan.
- Mencegah double submit saat request berjalan.
- Dari keranjang kosong, pilih **Periksa pesanan tertunda**. Tamu harus memilih **Buka pesanan tamu** sebelum melihat data. Setelah `400`, koreksi data tanpa menimpa keranjang baru.
- Jika detail gagal dimuat, buka kembali pesanan dari checkout. Hapus percobaan hanya setelah detail yang cocok berhasil dimuat.

### 2.4 `/order/[accessToken]` — Konfirmasi dan Pembayaran Order

Halaman pemilik token order. Link ini rahasia dan tidak boleh dibagikan.

Isi:

- Nomor order, status order, timeline singkat.
- Daftar item dengan harga menu dan fee jastip terpisah, subtotal menu, total fee
  jastip, grand total.
- Saat `WAITING_PAYMENT`:
  - nominal yang harus dibayar;
  - gambar QRIS statis tenant dari snapshot order;
  - nama merchant dan instruksi;
  - tombol unduh atau simpan QRIS;
  - form unggah bukti bayar: file gambar, nama pengirim, catatan;
  - status payment terakhir: belum unggah, menunggu verifikasi, ditolak beserta
    alasan;
  - tombol **Kirim Ulang Bukti Bayar** bila payment ditolak.
- Setelah `PAYMENT_VERIFIED` dan seterusnya:
  - nomor resi;
  - tombol unduh receipt gambar (PNG);
  - link unik tracking;
  - status saat ini dan timeline lengkap.
- Bila `FAILED_EXPIRED`: alasan gagal dari Admin.
- Bila selesai: status selesai, receipt, resi.
- Tombol refresh status.

### 2.5 `/track` dan `/track/[trackingToken]` — Tracking Order

Dua pintu masuk:

1. `/track`: form nomor resi dan nomor HP/WhatsApp.
2. `/track/<trackingToken>` dari link unik: token terbaca, customer tetap mengisi
   nomor HP/WhatsApp.

Setelah verifikasi cocok, tampil:

- Nomor order, nomor resi, status saat ini.
- Timeline status: waktu, status, catatan yang relevan untuk customer.
- Receipt gambar (PNG, unduh).
- Gambar bukti pembelian order ini beserta peringatan privasi. Hanya bukti milik
  order ini yang tampil (keputusan A-07).
- Alasan bila `FAILED_EXPIRED`.
- Tanpa data order lain.
- Verifikasi MVP hanya mencocokkan nomor HP yang diisi dengan nomor HP order
  (format `+62`), tanpa OTP. Batasi percobaan.

State:

- Nomor resi atau nomor HP tidak cocok: pesan generik, jangan bocorkan data.
- Terlalu banyak percobaan: pesan tunggu beberapa saat (`429`).
- Link token tidak valid atau beda tenant: halaman tidak ditemukan.

### 2.6 `/account/*` — Akun Customer (Opsional)

| Route | Isi |
|---|---|
| `/account/login` | Login dengan nomor HP atau email dan password |
| `/account/register` | Form nama, nomor HP, email opsional, password |
| `/account/orders` | Riwayat order milik customer di tenant ini |
| `/account/orders/[id]` | Detail order dan receipt, status tracking |

Aturan:

- Akun hanya berlaku di tenant ini.
- Jika access token kedaluwarsa, **Keluar dan akhiri sesi lama** memakai refresh token. Sesi lebih baru tetap aktif. **Keluar di perangkat ini** hanya menghapus sesi lokal.
- Jika server tidak mengonfirmasi pencabutan, tampilkan peringatan. Password baru maksimal 72 byte UTF-8.
- Riwayat hanya menampilkan order dengan `customer_id` milik customer tersebut.
- Guest checkout sebelumnya tidak otomatis muncul di riwayat akun baru.

---

## 3. Backoffice — Autentikasi dan Pemilihan Tenant

Host backoffice: `admin.<PLATFORM_BASE_DOMAIN>`.

### 3.1 `/login`

- Form email dan password.
- Error jelas untuk kredensial salah atau akun nonaktif.
- Tidak menampilkan pesan error sebelum submit.
- Super Admin langsung masuk ke `/super-admin/dashboard`.
- Admin Jastiper satu membership langsung masuk ke `/admin/dashboard`.
- Re-Jastiper satu membership langsung masuk ke `/rejastiper/dashboard`.
- User dengan beberapa membership diarahkan ke `/select-tenant`.

### 3.2 `/select-tenant`

- Daftar membership aktif: nama tenant, slug, role.
- Pilih satu tenant.
- Setelah memilih, token baru berisi tenant aktif dan role membership.
- Re-Jastiper bisa membuka halaman ini lagi dari menu akun untuk pindah tenant.

### 3.3 Guard Role

- Layout `/admin/*` hanya untuk membership `ADMIN_JASTIPER`.
- Layout `/rejastiper/*` hanya untuk membership `RE_JASTIPER`.
- Layout `/super-admin/*` hanya untuk `platform_role = SUPER_ADMIN`.
- Bila role salah, tampil halaman 403 atau redirect ke dashboard role yang benar.
- Menu navigasi hanya menautkan route yang ada.

---

## 4. Dashboard Admin Jastiper (`/admin/*`)

Desktop memakai sidebar dengan grup Operasional (Dasbor, Order), Katalog & Tim
(Menu, Re-Jastiper), Pembayaran (QRIS), dan Sistem (Laporan, Pengaturan). Mobile
memakai bottom nav 4 destinasi utama (Dasbor, Order, Menu, Lainnya) dengan sheet
"Lainnya" berisi Re-Jastiper, QRIS, Laporan, dan Pengaturan. Toggle tema
terang/gelap ada di topbar. Tabel berubah menjadi kartu bertumpuk di bawah 768px.

### 4.1 `/admin/dashboard`

Kartu ringkasan:

- Order Menunggu Pembayaran.
- Order perlu verifikasi bukti bayar.
- Order Pembayaran Diverifikasi siap ditandai siap.
- Order Siap Diproses.
- Order Diproses.
- Order Bukti Pembelian Diunggah perlu dicek.
- Order Selesai hari ini.
- Bila QRIS belum aktif, banner peringatan dengan tautan ke `/admin/qris`.
- Bila menu etalase kosong, banner dengan tautan ke `/admin/menus`.
- Aksi cepat ke daftar order terfilter.

### 4.2 `/admin/orders`

- Filter status, rentang tanggal, dan pencarian nomor order, nama, atau nomor HP.
- Tab status atau dropdown status.
- Kartu order: nomor order, nama customer, total, status, waktu, pelaksana saat
  ini, nomor resi bila ada.
- Pagination.
- Klik kartu membuka `/admin/orders/[id]`.

### 4.3 `/admin/orders/[id]`

Bagian:

- Header: nomor order, status, nominal, waktu, QRIS yang dipakai.
- Item order: nama menu, Toko, harga menu, fee jastip per unit, jumlah, subtotal.
  Harga menu dan fee jastip ditampilkan terpisah.
- Kontak customer: nama, nomor HP, catatan.
- Payment: riwayat percobaan, bukti bayar, nama pengirim, status, verifikasi/tolak.
- Receipt dan resi: nomor, waktu, pratinjau dan tombol unduh receipt gambar (PNG).
- Assignment: pelaksana aktif, sumber, riwayat assignment.
- Bukti pembelian: daftar file, pengunggah, waktu, dan penanda bahwa bukti tampil
  ke customer di tracking (dengan peringatan privasi).
- Timeline status.

Aksi sesuai status:

- `WAITING_PAYMENT`:
  - **Verifikasi Pembayaran** (hanya untuk payment `SUBMITTED`);
  - **Tolak Bukti Bayar** dengan alasan wajib;
  - **Tandai Gagal/Kadaluarsa** dengan alasan wajib.
- `PAYMENT_VERIFIED`:
  - **Tandai Siap Diproses**;
  - **Tandai Gagal/Kadaluarsa**.
- `READY_TO_PROCESS`:
  - **Proses Sendiri**;
  - **Assign ke Re-Jastiper** dengan pilihan dari daftar Re-Jastiper aktif tenant;
  - **Tandai Gagal/Kadaluarsa**.
- `IN_PROCESS`:
  - **Unggah Bukti Pembelian** bila assignment milik Admin sendiri;
  - **Tandai Gagal/Kadaluarsa**.
- `PURCHASE_PROOF_UPLOADED`:
  - **Tandai Selesai**;
  - **Unggah Bukti Tambahan** bila assignment milik Admin sendiri;
  - **Tandai Gagal/Kadaluarsa**.
- `COMPLETED` dan `FAILED_EXPIRED`: hanya lihat, tanpa aksi ubah status.

Konfirmasi:

- Aksi yang mengubah status terminal atau assign memakai dialog konfirmasi.
- Alasan wajib untuk tolak bayar dan gagal/kadaluarsa.
- Tampilkan error server (`409`, `400`) dengan jelas.

### 4.4 `/admin/menus`

Tiga bagian atau tab:

1. **Etalase Tenant**
   - Daftar menu yang dijual di tenant.
   - Kolom: nama menu, Toko, harga katalog, fee jastip tenant, ketersediaan,
     urutan. Harga menu dan fee jastip tampil terpisah.
   - Aksi: ubah ketersediaan, atur urutan, hapus dari etalase.
   - Info: fee jastip mengikuti pengaturan tenant di `/admin/settings`.
2. **Katalog Global**
   - Pencarian menu global dari Super Admin.
   - Filter Toko dan kategori.
   - Tombol **Tambahkan ke Etalase**.
   - Harga global hanya baca.
3. **Menu Custom**
   - Daftar menu custom milik tenant.
   - Tombol **Tambah Menu Custom**.
   - Form: nama, deskripsi, kategori, harga, gambar, Toko opsional atau berdiri
     sendiri.
   - Aksi ubah dan nonaktifkan.
   - Validasi: nama wajib, harga minimal 0, Toko harus Toko global aktif bila
     dipilih.

### 4.5 `/admin/rejastipers`

- Daftar Re-Jastiper di tenant: nama, email, nomor HP, status membership, jumlah
  assignment aktif.
- Tombol **Tambah/Undang Re-Jastiper**.
- Form menambah Re-Jastiper:
  - email wajib;
  - bila email sudah terdaftar sebagai akun `MEMBER`, sistem menambahkan membership
    `RE_JASTIPER` ke tenant ini (tidak membuat akun baru);
  - bila email belum terdaftar, isi nama, nomor HP, dan password awal untuk
    mendaftarkan akun Re-Jastiper baru;
  - info bahwa kredensial diserahkan Admin ke Re-Jastiper secara langsung (tidak
    ada notifikasi email/WA di MVP).
- Aksi per Re-Jastiper: suspend atau hapus membership dari tenant.
- Suspend/hapus ditolak bila Re-Jastiper masih punya assignment aktif; tampilkan
  pesan yang jelas.
- Admin hanya bisa mengelola membership `RE_JASTIPER` di tenantnya sendiri. Tidak
  ada pengelolaan Admin Jastiper atau tenant lain.

### 4.6 `/admin/qris`

- Kartu QRIS aktif: gambar pratinjau, label, nama merchant, waktu aktif, tombol
  **Ganti QRIS**.
- Form unggah QRIS: gambar JPEG atau PNG, label, nama merchant. Jika gambar rusak, QRIS lama tetap aktif.
- Konfirmasi bahwa mengganti QRIS tidak mengubah order lama yang masih menunggu
  pembayaran.
- Riwayat QRIS: daftar QRIS nonaktif dengan waktu aktif dan nonaktif.
- Tombol **Aktifkan Kembali** untuk QRIS di riwayat.
- Tidak ada fitur generate QRIS otomatis di MVP.

### 4.7 `/admin/settings`

- Profil dan branding: nama brand, deskripsi, logo, warna utama, kontak WhatsApp.
- Slug dan subdomain tampil read-only. Perubahan lewat Super Admin.
- Fee jastip flat per item (Rupiah). Satu nilai untuk semua menu tenant di MVP.
- Pengaturan fulfillment: izin assign manual, izin pool klaim.
- Ringkasan alamat storefront tenant.
- Simpan per bagian dengan validasi.
- Peringatan perubahan belum tersimpan.

### 4.8 `/admin/reports`

Laporan performa Admin Jastiper sesuai D-01 dan D-09. Route ini MVP.

Filter:

- Rentang tanggal `Dari` dan `Sampai` (default 30 hari terakhir), tombol
  **Terapkan**. Tanggal mengikuti zona `Asia/Jakarta`.

Isi:

- Ringkasan order per status untuk rentang terpilih: jumlah order untuk 7 status
  (`WAITING_PAYMENT` sampai `FAILED_EXPIRED`). Total order, nilai order selesai
  (`grand_total`), dan total fee jastip order selesai ditampilkan jelas.
- Tabel **Performa Re-Jastiper**: nama Re-Jastiper, jumlah order selesai, jumlah
  order aktif, dan waktu terakhir aktif. Baris untuk Admin Jastiper sendiri
  (`SELF`) boleh ditampilkan sebagai informasi, bukan Re-Jastiper.
- Tautan **Daftar order** ke `/admin/orders`.

Batasan MVP (D-09):

- Tidak ada breakdown per menu atau Toko, tren, atau ekspor CSV/Excel.
- Tidak ada data pribadi customer di laporan.
- Filter Toko/menu terlaris di mockup bukan scope MVP; jangan menambah endpoint
  atau data baru untuk itu tanpa keputusan produk.
- Re-Jastiper dan Super Admin tidak dapat membuka laporan Admin;
  `/admin/*` tetap khusus Admin Jastiper.

State:

- Rentang kosong: pesan jelas dan angka nol, bukan data palsu.
- Rentang tidak valid (`from > to`): pesan validasi.
- Gagal memuat: pesan error dengan tombol coba lagi.

---

## 5. Dashboard Re-Jastiper (`/rejastiper/*`)

Mobile-first. Fokus pada order yang bisa diklaim dan order yang sedang dikerjakan.

### 5.1 `/rejastiper/dashboard`

- Nama tenant aktif dan tombol **Pindah Tenant** ke `/select-tenant`.
- Kartu ringkasan: jumlah pool tersedia, order aktif saya, order selesai.
- Bila pool klaim tidak diaktifkan tenant, tampil info bahwa pool tidak tersedia.
- Pintasan ke `/rejastiper/pool` dan `/rejastiper/orders`.

### 5.2 `/rejastiper/pool`

- Daftar order `READY_TO_PROCESS` tanpa assignment di tenant aktif.
- Kartu pool: nomor order, ringkasan item dan jumlah, catatan order, waktu masuk
  pool. Nama, nomor HP, dan alamat customer tidak ditampilkan atau dikirim API
  sebelum klaim (D-08).
- Tombol **Klaim Order**.
- Bila klaim berhasil, arahkan ke detail order.
- Bila `409` karena sudah diklaim, tampil pesan dan muat ulang daftar.
- Empty state jelas.

### 5.3 `/rejastiper/orders`

- Filter status: aktif dan riwayat.
- Daftar order yang di-assign manual atau diklaim.
- Kartu: nomor order, ringkasan item, status, nomor resi bila ada.
- Klik membuka detail.

### 5.4 `/rejastiper/orders/[id]`

- Header: nomor order, status, nomor resi, receipt unduh.
- Item order, jumlah, catatan.
- Kontak customer setelah order menjadi milik Re-Jastiper tersebut.
- Timeline status.
- Aksi:
  - `READY_TO_PROCESS`: tombol **Mulai Proses**.
  - `IN_PROCESS`: form unggah bukti pembelian.
  - `PURCHASE_PROOF_UPLOADED`: lihat bukti, boleh unggah bukti tambahan.
  - Status terminal: hanya lihat.
  - Peringatan saat unggah: unggah bukti untuk order ini saja; jangan sertakan
    data customer lain karena bukti tampil di tracking customer.
- Tidak ada tombol verifikasi pembayaran, selesai, atau gagal.

---

## 6. Dashboard Super Admin (`/super-admin/*`)

### 6.1 `/super-admin/dashboard`

- Kartu: jumlah tenant aktif, tenant suspended, jumlah order per status lintas
  tenant, jumlah Toko, jumlah menu global.
- Daftar tenant terbaru.
- Masuk ke monitoring.

### 6.2 `/super-admin/tenants`

- Daftar tenant: nama, slug, subdomain, status, Admin Jastiper, jumlah order,
  QRIS aktif.
- Tombol **Buat Tenant**.
- Form buat tenant: nama, slug, deskripsi. Sistem membuat subdomain platform.
- Aksi cepat aktifkan atau suspend.

### 6.3 `/super-admin/tenants/[id]`

Tab atau bagian:

- Profil tenant: nama, slug, status, deskripsi, branding yang dipakai.
- Domain: daftar domain, domain utama, status. Custom domain bersifat read-only
  dan ditandai "Belum tersedia di MVP" (D-07); tidak ada form tambah custom
  domain di MVP.
- Admin Jastiper dan anggota: daftar membership, tambah membership Re-Jastiper atau
  Admin Jastiper.
- QRIS: status QRIS aktif (metadata saja, bukan pengelolaan).
- Ringkasan monitoring order tenant.

Aksi:

- Aktifkan atau suspend tenant.
- Ubah nama atau deskripsi.
- Tambah atau ubah status membership.
- Tidak ada aksi verifikasi pembayaran atau ubah status order.

### 6.4 `/super-admin/domains`

- Daftar semua domain platform tenant.
- Kolom: hostname, tenant, tipe, domain utama, status.
- Petunjuk bahwa custom domain penuh belum tersedia di MVP. Halaman ini read-only
  untuk custom domain (D-07); tidak ada aksi tambah/verifikasi domain custom.
- Validasi hostname unik saat menambah domain nanti.

### 6.5 `/super-admin/stores`

- Daftar Toko global.
- Buat dan ubah Toko: nama, slug, deskripsi, alamat, gambar.
- Nonaktifkan Toko.
- Info dampak: Toko nonaktif menyembunyikan menu globalnya dari storefront.

### 6.6 `/super-admin/catalog`

- Daftar menu global dengan filter Toko, kategori, status, dan pencarian.
- Buat dan ubah menu global: Toko wajib, nama, deskripsi, kategori, harga, gambar,
  status aktif.
- Harga di sini adalah harga katalog. Tenant menambah margin lewat fee jastip.
- Nonaktifkan menu global.

### 6.7 `/super-admin/users`

- Daftar akun staff: nama, email, platform role, status, membership count.
- Buat akun: email, nama, password awal, nomor HP, platform role default `MEMBER`.
- Ubah status akun.
- Lihat dan kelola membership tenant dari detail user atau detail tenant.
- Tidak menampilkan password hash.

### 6.8 `/super-admin/monitoring`

- Ringkasan lintas tenant.
- Daftar order: filter tenant, status, tanggal, pencarian.
- Detail order read-only: item, status, timeline, payment status, receipt/resi
  metadata. Tanpa aksi tulis.
- Tidak menampilkan file bukti bayar atau bukti pembelian kecuali keputusan
  keamanan khusus di masa depan.

---

## 7. Daftar Route untuk Pemeriksaan Link

Rencana route yang harus konsisten saat implementasi:

Storefront:

- `/`
- `/cart`
- `/checkout`
- `/order/[accessToken]`
- `/track`
- `/track/[trackingToken]`
- `/account/login`
- `/account/register`
- `/account/orders`
- `/account/orders/[id]`

Backoffice:

- `/login`
- `/select-tenant`
- `/admin/dashboard`
- `/admin/orders`
- `/admin/orders/[id]`
- `/admin/menus`
- `/admin/rejastipers`
- `/admin/qris`
- `/admin/reports`
- `/admin/settings`
- `/rejastiper/dashboard`
- `/rejastiper/pool`
- `/rejastiper/orders`
- `/rejastiper/orders/[id]`
- `/super-admin/dashboard`
- `/super-admin/tenants`
- `/super-admin/tenants/[id]`
- `/super-admin/domains`
- `/super-admin/stores`
- `/super-admin/catalog`
- `/super-admin/users`
- `/super-admin/monitoring`

Route lama POS resto (`/dashboard`, `/tenants*`, `/dashboard/analytics`, POS `/`,
POS staff flow) tidak menjadi acuan lagi. Harness links/web harus diperbarui
mengikuti peta route baru.
