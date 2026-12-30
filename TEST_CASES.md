# TEST CASES — Platform Jastip Multi-Tenant White-Label

**Status**: Final v2.0 — konsep baru, siap dieksekusi saat implementasi tersedia  
**Tanggal**: 2026-12-30  
**Pemilik**: pm / QA  
**Sumber kebenaran**: `PRD.md` v2.1, `docs/DATA_MODEL.md` v2.1, `docs/API.md` v2.1, `docs/PAGES.md` v2.1, keputusan desain D-01..D-09  
**Menggantikan**: test case konsep POS resto yang sudah dihapus

Dokumen ini adalah test case konsep baru. Semua nama model, role, status, dan
endpoint mengikuti dokumen sumber di atas. Test case ini belum merupakan hasil
eksekusi; status eksekusi dicatat di laporan QA terpisah.

---

## 1. Konvensi dan Cara Pakai

- **ID**: `<DOMAIN>-<NN>`; domain: `AUTH`, `TNT`, `SF`, `ADM`, `RJ`, `SA`, `UI`,
  `XC`, `BLD`.
- **Prioritas**: `P0` = blocker keamanan, isolasi tenant, atau alur uang/order
  utama; `P1` = fitur MVP wajib; `P2` = kualitas, edge, atau UX tambahan.
- **Referensi**: kode user story PRD (`C-*`, `AJ-*`, `RJ-*`, `SA-*`), bagian
  dokumen (`PRD`, `DATA_MODEL`, `API`, `PAGES`), dan keputusan desain (`D-*`).
- **Prasyarat umum** (kecuali disebut lain): backend dan storefront/backoffice
  berjalan dengan database uji berisi seed konsep baru:
  - tenant `tenant-a` dan `tenant-b`, masing-masing punya domain platform dan satu
    Admin Jastiper aktif;
  - satu Re-Jastiper yang menjadi member di `tenant-a` dan `tenant-b`;
  - Toko global aktif, menu global aktif, menu custom tenant, tenant etalase aktif,
    dan QRIS statis aktif di tiap tenant;
  - contoh angka uji: harga menu Rp20.000, fee jastip Rp5.000 per unit, qty 2
    menghasilkan subtotal menu Rp40.000, total fee Rp10.000, grand total Rp50.000;
  - order uji untuk tiap status: `WAITING_PAYMENT`, `PAYMENT_VERIFIED`,
    `READY_TO_PROCESS`, `IN_PROCESS`, `PURCHASE_PROOF_UPLOADED`, `COMPLETED`,
    `FAILED_EXPIRED`.
- **Peran uji**: `super@test.local`, `admin-a@test.local`,
  `admin-b@test.local`, `rejastiper@test.local`, `customer-a@test.local`.
  Gunakan password uji, bukan password asli. Jangan menempel token, secret, atau
  data pribadi nyata di laporan.
- **Cara eksekusi**:
  - API diuji lewat HTTP/harness API;
  - UI diuji di browser mobile 390px dan desktop 1280px;
  - desain/tema diuji lewat inspeksi token dan `design/check.mjs` setelah
    implementasi designer;
  - build diuji lewat `tsc`, build Next.js, dan `pnpm harness` yang sudah direset
    untuk kontrak baru.
- **Status hasil**: `lulus`, `gagal`, `belum diuji`, atau `terblokir`. Setiap
  kegagalan dicatat dengan ID test, langkah, output, dan `file:line` bila ada.
- **Catatan SQLite harness**: partial unique index, `mode: 'insensitive'`, dan raw
  SQL Postgres-only tidak diuji penuh di SQLite. Aturan yang sama wajib diuji di
  PostgreSQL staging dan dijaga di transaksi aplikasi.
- **Jangan menjalankan harness API bersamaan dengan dev server** yang memakai
  Prisma client hasil generate harness.

---

## 2. Cakupan

| Domain | Fokus | Jumlah TC |
|---|---|---|
| AUTH | Auth staff/customer, multi-tenant selection, membership, JWT, RBAC dasar | 12 |
| TNT | Tenant, domain/host, isolasi, white-label, marketplace negative | 8 |
| SF | Storefront customer, katalog, checkout, QRIS, bukti bayar, tracking, akun | 18 |
| ADM | Admin Jastiper: setting, QRIS, etalase, order, receipt/resi, bukti, laporan | 18 |
| RJ | Re-Jastiper multi-tenant, pool, klaim, proses, unggah bukti | 10 |
| SA | Super Admin: tenant, domain, Toko, katalog, user, membership, monitoring | 10 |
| UI | Sistem desain NOTA, dark mode, aksesibilitas, route/link, format | 10 |
| XC | Keamanan, kontrak error, transaksi, file upload, snapshot, scope MVP | 12 |
| BLD | Build, migrasi, harness, sinkronisasi dokumen/desain | 4 |
| **Total** | | **102** |

Pemetaan user story PRD v2.1:

| PRD | Test case utama |
|---|---|
| Customer C-01..C-13 (C-14 notifikasi lanjutan) | `SF-01`..`SF-18`, `TNT-02`, `TNT-07` |
| Admin Jastiper AJ-01..AJ-18, AJ-17 laporan MVP (AJ-19/AJ-20 lanjutan) | `ADM-01`..`ADM-18` |
| Re-Jastiper RJ-01..RJ-10 (RJ-11 rating lanjutan) | `RJ-01`..`RJ-10` |
| Super Admin SA-01..SA-10 (SA-11 custom domain, SA-12 PJSP lanjutan) | `SA-01`..`SA-10` |
| Keputusan desain D-01..D-09 | `ADM-17`, `ADM-18`, `UI-01`..`UI-06`, `SF-16`, `SF-17`, `RJ-04`, `SA-02`, `SA-03`, `XC-05`, `BLD-04` |

Fitur yang secara eksplisit **di luar MVP** dan tidak boleh diuji sebagai
kewajiban lulus: generate QRIS via PJSP, multi-QRIS aktif, QRIS dinamis/callback,
rekonsiliasi otomatis, notifikasi WA/email, rating/review Re-Jastiper, laporan per
menu/Toko/tren/ekspor, multi-admin per tenant, dispute/refund, custom domain penuh
dan verifikasi DNS, import CSV/Excel, auto-expiry/pembatalan otomatis, payout
pelaksana, akun customer global lintas tenant. Keberadaan endpoint/UI fitur ini
diperiksa negatif di `XC-07` dan `XC-12`.

---

## 3. Test Case per Domain

### 3.1 AUTH — Akun, Login, Membership, dan JWT

| ID | Referensi | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| AUTH-01 | PRD §2, API §3, PAGES §3.1 | Seed konsep baru, user staff aktif | Login `super@test.local`, `admin-a@test.local`, dan `rejastiper@test.local` dengan password benar lewat `POST /api/auth/login` | 200; respons memuat user, daftar membership, dan token; Super Admin tanpa `activeTenantId`; Admin/Re-Jastiper mendapat konteks membership sesuai role; tidak ada `passwordHash` | P0 |
| AUTH-02 | PRD §9, API §3 | Backend hidup | Login dengan email tidak terdaftar, password salah, atau akun berstatus `SUSPENDED` | Email/password salah → 401 dengan pesan generik; akun suspended → 401/403 tanpa token; tidak membocorkan keberadaan akun; tidak ada 500 | P0 |
| AUTH-03 | PRD §9, API §1.2 | Backend hidup | Kirim body login tidak lengkap, email tidak valid, atau password kosong | 400 validasi; tidak ada token; proses backend tetap hidup | P1 |
| AUTH-04 | PRD §9, API §3 | Sudah login | Panggil `GET /api/auth/me`, `POST /api/auth/refresh`, lalu `POST /api/auth/logout`; ulangi `/me` memakai token lama | `/me` 200 memuat profil, platform role, membership, tenant aktif; refresh valid menghasilkan access baru; logout sukses; token setelah logout/diinvalidasi → 401; tidak ada `passwordHash` | P0 |
| AUTH-05 | PRD §9, API §3 | Re-Jastiper punya membership di dua tenant | Login user multi-membership, pilih tenant lewat `POST /api/auth/select-tenant`, lalu coba pilih tenant yang bukan membership-nya | Respons login meminta pemilihan tenant dengan daftar membership aktif; pilih tenant valid → token berisi `activeTenantId` dan `membershipRole` yang benar; pilih tenant tanpa membership → 404; tidak ada akses data tenant lain | P0 |
| AUTH-06 | PRD §2, API §3 | Re-Jastiper member di tenant-a dan tenant-b | Pilih tenant-a, panggil endpoint tenant, pindah ke tenant-b lewat `/select-tenant`, lalu coba akses data tenant-a dengan token baru dan token lama | Token baru hanya membawa tenant-b; data tenant-b tampil; akses tenant-a dengan token baru → 404/403; token lama tidak dapat dirombak menjadi tenant baru; masa access token maksimal 15 menit | P0 |
| AUTH-07 | PRD §2, API §3, API §5.1 | Admin Jastiper tenant-a dan Super Admin | Coba registrasi publik staff; lalu Admin menambah Re-Jastiper baru via `POST /api/admin/rejastipers`; tambahkan akun email yang sudah terdaftar; coba email Super Admin | Tidak ada endpoint/route registrasi publik staff; Admin dapat membuat akun Re-Jastiper baru atau menambahkan akun `MEMBER` yang sudah ada ke tenant-a; duplikat membership atau email Super Admin → 409; membership `ADMIN_JASTIPER` tidak dapat dibuat Admin | P0 |
| AUTH-08 | PRD §8.2, API §5.1 | Re-Jastiper punya assignment aktif; user lain tanpa assignment | Admin suspend/remove membership Re-Jastiper yang masih punya assignment `ACTIVE`; ulangi untuk Re-Jastiper tanpa assignment; lalu coba login/akses user yang di-suspend | Yang masih punya assignment aktif → 409 dan membership tidak berubah; tanpa assignment → sukses/soft update; user nonaktif tidak bisa login atau akses data; password hash tidak pernah muncul | P0 |
| AUTH-09 | PRD §10, API §2.2 | Token Super Admin dan token Admin Jastiper | Super Admin memanggil endpoint `/api/admin/*`, `/api/rejastiper/*`, dan `/api/admin/reports/summary`; Admin Jastiper memanggil `/api/super-admin/*` | Super Admin → 403 untuk route role tenant/laporan Admin; Admin → 403 untuk route Super Admin; tidak ada perubahan data; tidak ada 500 | P0 |
| AUTH-10 | PRD §2, PRD §4.7, API §2.2 | Tenant-a dan tenant-b aktif | Daftar/login customer di storefront tenant-a; coba pakai token customer tenant-a di request tenant-b; coba checkout guest tanpa login | Token customer memuat `customerId` dan `tenantId` tenant-a; request lintas tenant/host → 404; guest checkout tetap dapat membuat order tanpa akun; password/identitas customer tidak bocor di respons publik | P0 |
| AUTH-11 | PRD §10, API §1.3 | Token tiap role tersedia | Tukar penggunaan token: token customer ke endpoint staff, token staff ke endpoint customer, token Re-Jastiper ke endpoint Admin, token Admin ke endpoint Re-Jastiper | Semua kombinasi lintas jenis token ditolak 401/403; tidak ada endpoint staff yang menerima token customer; data tidak berubah | P0 |
| AUTH-12 | PRD §9, PRD §12, API §3 | Backend dengan konfigurasi uji | Decode JWT access dan refresh, ukur masa berlaku; jalankan backend `NODE_ENV=production` tanpa `JWT_SECRET`; cek respons user dari beberapa endpoint | Access ±15 menit, refresh ±7 hari; produksi tanpa `JWT_SECRET` gagal start jelas tanpa fallback hardcoded; tidak ada `passwordHash` di respons login/me/list/detail mana pun | P1 |

### 3.2 TNT — Tenant, Domain, Resolusi Host, dan Isolasi

| ID | Referensi | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| TNT-01 | PRD §1, API §7.1, PAGES §6.2 | Token Super Admin | Buat tenant baru dengan nama dan slug valid; ulangi slug yang sudah dipakai; coba slug terlarang (`auth`, `login`, `track`, `api`, `admin`) | Tenant dibuat dengan status awal sesuai kontrak; domain platform `<slug>.<PLATFORM_BASE_DOMAIN>` aktif/primary dibuat otomatis; slug duplikat/terlarang → 400/409; tenant baru belum tampil di storefront sampai diaktifkan | P0 |
| TNT-02 | PRD §9, API §2.2 | Domain tenant-a dan tenant-b terdaftar | Panggil storefront dengan `Host`/`X-Forwarded-Host` huruf besar dan port; pakai host tidak dikenal; pakai host tenant yang di-suspend; kirim `X-Tenant-Host` ke route staff | Host dinormalisasi lowercase tanpa port dan me-resolve tenant benar; host tidak dikenal atau tenant nonaktif → 404 tanpa data; `X-Tenant-Host` hanya diterima route `/api/storefront/*`, di route staff diabaikan; query tenant development mati di production | P0 |
| TNT-03 | PRD §7, API §2.2, API §5 | Dua tenant dengan data masing-masing | Admin tenant-a mengakses list/detail/update data milik tenant-b dengan ID tenant-b; kirim `tenantId` tenant-b di query/body saat list/create/update | Semua akses lintas tenant → 404; `tenantId` dari query/body diabaikan untuk staff; operasi list/create tetap memakai tenant dari JWT; tidak ada data tenant-b yang berubah atau bocor | P0 |
| TNT-04 | PRD §8.4, API §7.1 | Tenant-a aktif dan punya data/order | Super Admin suspend tenant-a, coba akses storefront dan dashboard Admin tenant-a, lalu aktifkan kembali | Saat suspended storefront → 404 dan staf tenant tidak dapat mengakses data operasional (ditolak 403/404); tidak ada data hilang; setelah aktif kembali data dan akses pulih; respons bukan 500 | P0 |
| TNT-05 | PRD §6.1, API §7.1, D-07 | Login Super Admin, tenant-a punya domain platform | Buka `/super-admin/domains` dan detail tenant; cari aksi tambah/verifikasi custom domain | Domain platform tampil dengan hostname, tenant, tipe, utama, status; custom domain read-only dengan label "Belum tersedia di MVP"; tidak ada form/aksi tambah custom domain di MVP; percobaan menambah custom domain tidak membuat domain aktif atau dibalas belum tersedia | P1 |
| TNT-06 | PRD §7, API §1.2 | Data lengkap tenant-a dan tenant-b | Uji lintas tenant pada child resource utama: order, order item, payment, receipt, resi, assignment, proof, customers, tenant_menus, menus custom, qris_accounts, reports | Setiap akses berdasarkan ID milik tenant lain → 404 untuk staff/kustomer yang berhak; relasi anak tidak boleh lintas tenant; tidak ada perubahan data; tidak ada 500 | P0 |
| TNT-07 | PRD §1, PRD §11 R-09, API §9 | Storefront tenant-a dan API publik | Coba cari endpoint publik daftar tenant/jastiper; coba pilih jastiper; periksa semua tautan storefront tenant-a | Tidak ada endpoint daftar tenant/jastiper publik; tidak ada fitur pilih jastiper; tidak ada tautan lintas tenant; storefront hanya menampilkan brand dan menu tenant hasil resolusi host; percobaan endpoint tak ada → 404/405 | P0 |
| TNT-08 | PRD §2, API §2.2, PAGES §2.1 | Tenant-a dan tenant-b dengan branding berbeda | Buka storefront tenant-a di host tenant-a, lalu bandingkan data branding dengan tenant-b; coba ubah slug/status/domain lewat `PATCH /api/admin/tenant` | Storefront menampilkan nama, logo, deskripsi, warna, dan kontak tenant-a saja; warna mentah disimpan dan turunan kontrasnya dipakai; Admin tidak dapat mengubah slug, status tenant, atau domain (ditolak/diabaikan); tenant-b tidak terlihat | P1 |

### 3.3 SF — Storefront Customer

| ID | Referensi | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| SF-01 | PRD C-01, C-02, API §4.1 | Tenant-a punya menu global di etalase, menu custom, Toko aktif dan Toko nonaktif | Buka katalog `/` dan `GET /api/storefront/catalog` | Hanya menu aktif milik etalase tenant, menu global Toko aktif, dan menu custom aktif yang tampil; Toko nonaktif tidak tampil; menu tidak tersedia ditandai/tersembunyi sesuai kontrak; tidak ada menu tenant lain | P0 |
| SF-02 | PRD C-03, C-04, A-01 | Menu harga 20.000, fee tenant 5.000 | Buka katalog, cart, dan checkout untuk qty 2 | API mengirim `price` dan `jastipFeePerItem` terpisah; UI menampilkan "Harga menu Rp20.000" dan "Fee jastip Rp5.000/unit" sebagai dua baris, bukan satu harga gabungan; subtotal menu 40.000, total fee 10.000, grand total 50.000; fee dihitung server-side | P0 |
| SF-03 | PRD C-02, PAGES §2.1 | Ada beberapa Toko, kategori, dan menu custom standalone | Gunakan pencarian, filter Toko, filter kategori; buka menu custom tanpa Toko | Filter/pencarian mengembalikan subset benar; menu custom standalone tetap tampil; grup menu per Toko rapi; tidak ada error saat filter kosong | P1 |
| SF-04 | PRD C-05, C-07, API §4.2 | QRIS aktif, item tersedia | Checkout guest dengan nama, nomor HP/WhatsApp, catatan; submit order | 201/200; order dibuat `WAITING_PAYMENT`; snapshot kontak, subtotal, `jastip_total`, `grand_total`, dan snapshot QRIS tersimpan; order mendapat nomor order dan access token; UI mengarah ke `/order/<accessToken>`; tidak ada receipt/resi sebelum verifikasi | P0 |
| SF-05 | PRD C-06, A-05, PAGES §2.6 | Customer tenant-a punya akun; ada guest order lama | Checkout sebagai customer login, lalu buka `/account/orders`; cek guest order sebelumnya | Order login terhubung `customer_id`; riwayat hanya menampilkan order milik customer login; order guest tidak otomatis masuk riwayat; akun tenant-a tidak berlaku di tenant-b | P1 |
| SF-06 | PRD §7, API §4.2 | Keranjang valid | Kirim checkout dengan harga, fee, atau total yang dimanipulasi; kirim menu milik tenant lain atau menu nonaktif; ubah harga katalog/fee setelah order lalu buka order lama | Server menghitung ulang dari data tenant dan menolak input tidak valid/tidak tersedia dengan 400/409; order tersimpan memakai snapshot; perubahan katalog/fee setelahnya tidak mengubah order lama | P0 |
| SF-07 | PRD §4.1, API §4.2 | QRIS tenant dinonaktifkan; lalu aktifkan kembali | Checkout dengan field wajib kosong, nomor HP invalid, keranjang kosong; coba checkout saat QRIS belum aktif; klik submit ganda cepat saat QRIS aktif | Validasi → 400; QRIS belum aktif → checkout ditolak dengan pesan jelas ("Pemesanan belum dibuka"); tombol submit disabled/loading mencegah order ganda; setelah QRIS aktif checkout berhasil | P1 |
| SF-08 | PRD C-07, API §4.2 | Order `WAITING_PAYMENT` dengan token; QRIS tenant kemudian diganti | Buka `/order/<accessToken>` dan `GET /api/storefront/orders/:accessToken`; ganti QRIS tenant; buka order lagi; coba token invalid atau token tenant lain | Order menampilkan status, item, total terpisah, QRIS snapshot order, instruksi, dan form bukti bayar; QRIS lama tetap tampil pada order lama; token invalid/beda tenant → 404; tidak ada data order lain | P0 |
| SF-09 | PRD C-08, A-03, API §4.2 | Order `WAITING_PAYMENT` | Unggah bukti bayar berupa gambar valid + nama pengirim; unggah file tipe salah/terlalu besar; kirim bukti kedua saat payment masih `SUBMITTED` | Upload valid → payment `SUBMITTED`; order tetap `WAITING_PAYMENT`; file tipe salah/terlalu besar → 400/413; bukti kedua saat masih ada `SUBMITTED` → 409; bukti lama tetap tersimpan untuk audit | P0 |
| SF-10 | PRD §4.2, API §5.4 | Payment `SUBMITTED` milik order | Admin menolak payment dengan alasan; customer buka order dan mengunggah bukti baru; cek model pembayaran | Payment lama `REJECTED` dengan `rejection_reason`; order tetap `WAITING_PAYMENT`; customer melihat alasan dan form unggah ulang; payment baru dapat dibuat; riwayat lama tidak hilang | P0 |
| SF-11 | PRD C-11, A-02, API §4.3 | Order sudah `PAYMENT_VERIFIED` dan punya resi | Buka `/track/[trackingToken]` lalu isi nomor HP; buka `/track` lalu masukkan resi dan nomor HP format lokal; coba nomor salah, OTP tidak dikirim, lalu ulangi berkali-kali | Nomor HP dinormalisasi ke `+62` dan dicocokkan tanpa OTP; nomor benar menampilkan data; nomor salah memberi pesan generik; percobaan berulang memicu 429; token tracking kedaluwarsa/milik tenant lain → 404 | P0 |
| SF-12 | PRD C-10, C-12, C-13, A-07, D-08 | Order dengan receipt, bukti pembelian, dan timeline; ada order lain | Buka tracking setelah verifikasi HP; cek isi tracking dan gambar bukti pembelian; bandingkan dengan order lain | Tracking menampilkan nomor order, resi, status, timeline, receipt PNG, dan bukti pembelian order ini dengan peringatan privasi; alasan `FAILED_EXPIRED` tampil; tidak ada data order lain; data pribadi customer lain tidak muncul | P0 |
| SF-13 | PRD C-10, A-04, D-06 | Order sudah diverifikasi, receipt PNG tersedia | Buka halaman order customer setelah verifikasi; klik unduh receipt; periksa tipe file, isi, dan dimensi/acuan | Tombol unduh menghasilkan PNG, bukan PDF; receipt memuat nomor receipt/resi, item, harga menu dan fee jastip terpisah, total, dan status pembayaran; kanvas acuan 720px template terang; link tracking tersedia dan valid | P0 |
| SF-14 | PRD C-06, PAGES §2.6 | Customer tenant-a terdaftar | Daftar akun baru, login, logout, login dengan password salah; lihat riwayat; akses `/account/orders` tanpa token; cek akun tenant-b | Registrasi/login valid berhasil; kredensial salah ditolak generik; tanpa login diarahkan/ditolak; riwayat hanya order milik customer di tenant aktif; tenant-b tidak dapat memakai akun/order tenant-a | P1 |
| SF-15 | PRD §8.1, PAGES §2 | Storefront tenant-a aktif dan tidak aktif | Kunjungi semua route storefront: `/`, `/cart`, `/checkout`, `/order/[accessToken]`, `/track`, `/track/[trackingToken]`, `/account/login`, `/account/register`, `/account/orders`, `/account/orders/[id]`; cek state kosong/loading/galat/tenant tidak ada | Semua route ada dan tidak 404; state kosong/loading/galat jelas; tenant tidak dikenal menampilkan halaman "Storefront tidak tersedia" tanpa data; tidak ada tautan mati; halaman 404 generik untuk token salah | P1 |
| SF-16 | PRD §8.1, D-02 | Storefront mobile 390px dan desktop 1280px | Periksa header, tautan Lacak/Akun, bar keranjang sticky saat berisi, ketiadaan bottom tab, target sentuh, dan overflow | Header ringkas tampil; bar keranjang hanya muncul saat keranjang berisi; tidak ada bottom tab bar; target sentuh utama minimal 48px; tidak ada overflow horizontal; tampilan rapi di 390px dan 1280px | P1 |
| SF-17 | PRD §8.5, D-03, PAGES §1.1 | Browser dengan preferensi terang lalu gelap | Buka storefront dalam `prefers-color-scheme: dark` tanpa pilihan tersimpan, ubah toggle ke terang, reload, lalu ubah balik; uji semua halaman storefront | Tema awal mengikuti preferensi sistem; toggle mengubah `data-theme` dan `color-scheme`; pilihan tersimpan setelah reload; tidak ada flash tema; semua teks/kontrol AA; gambar menu/QRIS tidak difilter | P1 |
| SF-18 | PRD §1, R-09, API §9 | Storefront tenant-a | Cari elemen daftar jastiper/pilih jastiper di semua halaman storefront; coba akses host tenant tidak dikenal; cek tautan eksternal ke tenant lain | Tidak ada daftar jastiper, fitur pilih jastiper, atau tautan lintas tenant; host tak dikenal 404; storefront tidak menampilkan tenant lain; tidak ada endpoint publik daftar tenant | P0 |

### 3.4 ADM — Admin Jastiper

| ID | Referensi | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| ADM-01 | PRD AJ-01, AJ-07, PAGES §4.1 | Admin tenant-a login, ada order di tiap status | Buka `/admin/dashboard` dan panggil `GET /api/admin/dashboard/summary`; matikan QRIS atau kosongkan etalase | Ringkasan jumlah order per status sesuai data tenant-a; antrean kerja menaut ke filter yang benar; banner peringatan QRIS/etalase tampil saat belum siap; data tenant-b tidak ikut; tidak ada angka palsu saat kosong | P1 |
| ADM-02 | PRD AJ-02, AJ-03, AJ-16, API §5.1 | Admin tenant-a punya order tersimpan | Ubah nama brand, logo, warna, kontak, fee jastip, dan flag assign/pool lewat `PATCH /api/admin/tenant`; kirim fee negatif; kirim `slug`, `status`, `tenantId` | Perubahan branding/fee/flag tersimpan; fee minimal 0 (negatif → 400); fee baru tidak mengubah snapshot order lama; slug/status/domain ditolak/diabaikan; tenantId body/query diabaikan; respons tanpa password hash | P0 |
| ADM-03 | PRD AJ-06, API §5.2 | Admin tenant-a, QRIS aktif ada | Unggah QRIS baru, ganti QRIS aktif, aktifkan kembali QRIS lama; coba file salah tipe; cek order lama dan endpoint generate QRIS | Hanya satu QRIS aktif per tenant; riwayat tersimpan; order lama tetap merujuk QRIS snapshot lama; QRIS aktif baru dipakai order baru; file salah tipe ditolak 400; tidak ada fitur/endpoint generate QRIS PJSP di MVP | P0 |
| ADM-04 | PRD AJ-04, API §5.3 | Katalog global tersedia | Tambahkan menu global ke etalase; ulangi menu yang sama; ubah ketersediaan/urutan; hapus dari etalase; coba ubah harga menu global | Menu muncul di etalase dengan harga katalog dan fee tenant terpisah; duplikat → 409; ubah ketersediaan/urutan berhasil; hapus dari etalase tidak mengubah order lama; Admin tidak dapat mengubah harga/isi menu global (403/400); etalase kosong memberi state jelas | P0 |
| ADM-05 | PRD AJ-05, API §5.3 | Toko global aktif dan nonaktif tersedia | Buat menu custom terkait Toko aktif, lalu menu custom standalone; ubah; nonaktifkan; coba Toko nonaktif; coba harga negatif atau nama kosong | Menu custom tersimpan dan otomatis masuk etalase; `storeId` opsional; Toko nonaktif/ID invalid → 400; nama wajib dan harga minimal 0 (400); menu nonaktif tidak tampil di storefront; order lama tidak berubah | P1 |
| ADM-06 | PRD AJ-07, API §5.4 | Banyak order tenant-a dan satu order tenant-b | Buka `/admin/orders`; filter status/tanggal; cari nomor order/nama/HP; pindah halaman; buka detail order tenant-a; coba buka detail order tenant-b by ID | List hanya order tenant-a; filter/pencarian/pagination sesuai; kartu menampilkan nomor, customer, total, status, waktu, pelaksana, resi; detail memuat item snapshot, payment, bukti, assignment, receipt/resi, timeline; order tenant-b → 404 | P0 |
| ADM-07 | PRD AJ-08, AJ-09, API §5.4 | Order `WAITING_PAYMENT` dengan payment `SUBMITTED` milik tenant-a; payment `SUBMITTED` tidak valid | Panggil verify payment untuk payment valid; periksa order/payment/receipt/resi/history; lalu panggil verify lagi; panggil verify untuk payment non-`SUBMITTED` atau ID tenant lain | Verify valid → payment `VERIFIED`, order `PAYMENT_VERIFIED`, receipt PNG dan satu resi unik dibuat, history tertulis, semua dalam satu transaksi; verify kedua → 409; payment non-submitted/tenant lain → 409/404; tidak ada receipt/resi ganda | P0 |
| ADM-08 | PRD §4.2, R-06, API §5.4 | Order `WAITING_PAYMENT` dengan payment `SUBMITTED`; simulator kegagalan render receipt | Picu verify saat pembuatan receipt/PNG gagal; periksa state database; hilangkan gangguan lalu verify ulang | Transaksi rollback: payment tetap `SUBMITTED`, order tetap `WAITING_PAYMENT`, tidak ada receipt/resi/history baru; setelah gangguan hilang verify berhasil dan hanya satu receipt/resi yang ada; backend tidak crash | P0 |
| ADM-09 | PRD AJ-08, API §5.4 | Dua payment `SUBMITTED` berbeda order | Tolak payment dengan alasan kosong; tolak dengan alasan valid; tolak payment yang sudah `REJECTED`/`VERIFIED` | Alasan kosong → 400; tolak valid → payment `REJECTED` dengan alasan, order tetap `WAITING_PAYMENT`; payment non-submitted → 409; customer dapat melihat alasan dan mengunggah ulang | P1 |
| ADM-10 | PRD AJ-10, API §5.4 | Order `PAYMENT_VERIFIED` milik tenant-a, order `WAITING_PAYMENT` | Panggil endpoint ready dari order `PAYMENT_VERIFIED`; coba dari `WAITING_PAYMENT`; coba sebagai Re-Jastiper dan Super Admin | Dari status benar → `READY_TO_PROCESS`, history tertulis; dari status salah → 409; Re-Jastiper/Super Admin → 403; receipt/resi tetap ada | P1 |
| ADM-11 | PRD AJ-11, API §5.4 | Order `READY_TO_PROCESS`; Re-Jastiper aktif dan non-aktif di tenant; flag assign manual | Assign manual ke Re-Jastiper aktif; assign ulang ke Re-Jastiper lain; coba assign saat flag `allow_manual_assign=false`; coba user non-member atau tenant lain | Assign valid membuat assignment `ACTIVE` `MANUAL_ASSIGN`; assign ulang melepas assignment lama `RELEASED` lalu membuat baru; flag false → ditolak 4xx tanpa assignment; non-member/tenant lain → 404/400; state selain `READY_TO_PROCESS` → 404/409; selalu maksimal satu assignment `ACTIVE` | P0 |
| ADM-12 | PRD AJ-12, API §5.4 | Order `READY_TO_PROCESS` tanpa assignment; order dengan assignment Re-Jastiper | Admin `Proses Sendiri`/start pada order kosong; coba start saat sudah ada assignment Re-Jastiper; coba start di status lain | Start valid membuat assignment `ACTIVE` `SELF` untuk Admin dan order menjadi `IN_PROCESS`; coba saat ada assignment Re-Jastiper → 409; start di status salah → 409; history tertulis | P0 |
| ADM-13 | PRD AJ-12, API §5.4 | Order `IN_PROCESS` dengan assignment `SELF` Admin; order dengan assignment Re-Jastiper | Admin unggah bukti pembelian; unggah bukti tambahan setelah status `PURCHASE_PROOF_UPLOADED`; coba unggah pada order milik Re-Jastiper; coba file invalid | Upload admin pada `SELF` aktif → bukti tersimpan, upload pertama mengubah status `PURCHASE_PROOF_UPLOADED`; bukti tambahan diizinkan; pada assignment Re-Jastiper → 403/409; file invalid → 400/413; bukti tersimpan privat | P0 |
| ADM-14 | PRD AJ-13, API §5.4 | Order `PURCHASE_PROOF_UPLOADED` dengan minimal satu bukti; order tanpa bukti | Tandai selesai pada order dengan bukti; coba pada order tanpa bukti/status lain; coba ubah lagi setelah `COMPLETED` | Selesai valid → order `COMPLETED`, assignment aktif `COMPLETED`, history tertulis; tanpa bukti/status salah → 409; status terminal tidak dapat diubah; customer tracking melihat selesai | P1 |
| ADM-15 | PRD AJ-14, keputusan 13, API §5.4 | Order di setiap status non-terminal dan terminal | Admin tandai gagal tanpa alasan; dengan alasan; pada tiap status non-terminal; pada status terminal; amati assignment dan history; tunggu tanpa aksi | Alasan kosong → 400; dengan alasan → order `FAILED_EXPIRED`, assignment aktif `RELEASED`, history tertulis, alasan tampil ke customer; status terminal tidak dapat diubah; tidak ada job auto-expire yang mengubah order sendiri | P0 |
| ADM-16 | PRD AJ-15, AJ-18, API §5.1 | Admin tenant-a; Re-Jastiper sudah ada di tenant-b | Lihat daftar Re-Jastiper; tambah akun baru; tambah akun `MEMBER` existing; tambah email yang sudah member; suspend/remove; coba kelola membership Admin Jastiper; cek respons password hash dan notifikasi | Daftar menampilkan nama, email, nomor HP, status, jumlah assignment aktif; tambah valid membuat membership `RE_JASTIPER`/akun; duplikat → 409; suspend/remove dengan assignment aktif → 409; membership ADMIN/tanpa membership → 403/404; email Super Admin → 409; tidak ada password hash; tidak ada notifikasi WA/email terkirim | P1 |
| ADM-17 | PRD AJ-17, D-01, D-09, API §5.5 | Order tenant-a di beberapa status dengan berbagai `created_at`; Re-Jastiper punya assignment selesai/aktif; ada data tenant-b | Panggil `GET /api/admin/reports/summary` dengan rentang tanggal, tanpa parameter, `from > to`, format salah; bandingkan angka dengan data; uji akses role lain | Default 30 hari WIB; batas tanggal inklusif; `byStatus` berisi 7 status dengan nol untuk kosong; total dan nilai order selesai sesuai snapshot; baris Re-Jastiper sesuai completed/active/lastActive; `self` sesuai assignment `SELF`; data tenant-b tidak ikut; `from > to`/format salah → 400; Re-Jastiper/Super Admin → 403; tidak ada PII customer, data per menu/Toko, atau file ekspor; tidak ada tabel baru | P0 |
| ADM-18 | PRD AJ-17, PAGES §4.8, D-01, D-09 | Admin tenant-a login, ada data order | Buka `/admin/reports`; coba filter rentang; cek navigasi sidebar dan mobile sheet; cek state kosong dan galat; buka di tema gelap | Route ada dan tidak 404; filter mengubah data; kartu ringkasan status, total order, nilai order selesai, total fee, dan tabel performa Re-Jastiper tampil; tautan ke `/admin/orders`; empty/loading/error jelas; menu Laporan ada di sidebar dan sheet mobile; mobile tidak overflow; tema gelap AA; tidak ada filter Toko/menu terlaris/ekspor di MVP | P1 |

### 3.5 RJ — Re-Jastiper Multi-Tenant, Pool, dan Fulfillment

| ID | Referensi | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| RJ-01 | PRD RJ-01, RJ-02, API §3 | Re-Jastiper anggota tenant-a dan tenant-b; ada juga membership suspended/tenant suspended | Login, buka `/select-tenant`, pilih tenant-a; coba login dengan membership suspended; buka dashboard | Daftar hanya membership aktif; pilih tenant-a menghasilkan token dan redirect dashboard tenant-a; membership/tenant nonaktif tidak dapat dipilih atau diakses; tidak ada password hash | P0 |
| RJ-02 | PRD RJ-02, PAGES §5.1 | Re-Jastiper sudah login di tenant-a | Pindah ke tenant-b; buka URL detail order tenant-a dengan token tenant-b; cek isi dashboard/pool/order | Token baru membawa tenant-b; data tenant-a tidak tampil; akses order tenant-a → 404; pool/order yang ditampilkan hanya milik tenant-b; token lama tidak dapat dipakai untuk tenant-b | P0 |
| RJ-03 | PRD RJ-03, API §6 | Tenant-a punya order pool, order aktif, order selesai; tenant-b pool nonaktif | Buka `/rejastiper/dashboard` dan `GET /api/rejastiper/dashboard/summary`; coba tenant dengan `allow_pool_claim=false` | Ringkasan jumlah pool, order aktif sendiri, dan selesai sesuai tenant aktif; bila pool nonaktif tampil info dan tautan ke order saya; state kosong/loading/error jelas; tidak ada data tenant lain | P1 |
| RJ-04 | PRD RJ-04, D-08, API §6 | Ada order `READY_TO_PROCESS` tanpa assignment; pool aktif | Buka `/rejastiper/pool` dan `GET /api/rejastiper/pool`; periksa isi JSON dan UI; cek order di status lain atau yang sudah di-assign | Hanya order `READY_TO_PROCESS` tanpa assignment tenant aktif yang tampil; data memuat nomor order, ringkasan item/jumlah, catatan, waktu masuk pool; nama, nomor HP, dan alamat customer tidak ada di API maupun UI sebelum klaim; order status lain/assignment aktif tidak tampil | P0 |
| RJ-05 | PRD RJ-05, API §6 | Satu order pool; dua Re-Jastiper aktif tenant | Klaim order oleh Re-Jastiper A; klaim bersamaan oleh B; klaim order yang sudah di-assign atau beda tenant; klaim saat pool nonaktif | Satu klaim sukses membuat assignment `ACTIVE` `POOL_CLAIM` dengan `assigned_by` Re-Jastiper sendiri; pesaing mendapat 409 `ORDER_ALREADY_CLAIMED`; order beda tenant → 404; pool nonaktif → 403/409; tidak pernah ada dua assignment aktif | P0 |
| RJ-06 | PRD RJ-06, RJ-09, API §6 | Re-Jastiper punya order hasil assign dan klaim; ada order tenant lain | Buka `/rejastiper/orders` dan detail order miliknya; coba buka order tenant-b atau order yang belum/tidak di-assign ke dirinya | Hanya order yang di-assign/diklaim di tenant aktif yang tampil; detail menampilkan kontak customer setelah menjadi miliknya; order lain/tenant lain → 404; nama/HP customer pool tidak bocor sebelum klaim | P0 |
| RJ-07 | PRD RJ-07, API §6 | Order `READY_TO_PROCESS` di-assign ke Re-Jastiper; ada order di-assign ke Re-Jastiper lain | Re-Jastiper mulai proses order miliknya; coba mulai order milik Re-Jastiper lain; coba mulai order status lain | Miliknya → status `IN_PROCESS`, history tertulis; order orang lain/status salah → 404/409; Re-Jastiper tidak bisa memulai order pool tanpa klaim; backend tidak crash | P0 |
| RJ-08 | PRD RJ-08, API §6 | Order `IN_PROCESS` milik Re-Jastiper | Unggah bukti pembelian valid; coba unggah kedua setelah status `PURCHASE_PROOF_UPLOADED`; coba file invalid/terlalu besar; coba unggah pada order milik Re-Jastiper lain; periksa UI peringatan privasi | Upload valid oleh assignee aktif → bukti tersimpan dan upload pertama mengubah status `PURCHASE_PROOF_UPLOADED`; bukti tambahan diizinkan; file invalid → 400/413; order orang lain → 404; peringatan privasi tampil di form; file tidak publik | P0 |
| RJ-09 | PRD RJ-10, PRD §10, API §6 | Token Re-Jastiper tenant-a | Coba panggil endpoint Admin: verify/reject payment, ready, assign, complete, fail, QRIS, menu, settings, reports; coba endpoint Super Admin; coba detail order tanpa assignment | Semua upaya role/aksi Admin → 403; Super Admin → 403; detail order tanpa assignment/tenant lain → 404; tidak ada data atau status berubah; tidak ada tombol aksi Admin pada UI Re-Jastiper | P0 |
| RJ-10 | PRD RJ-09, RJ-10, PAGES §5.4 | Order Re-Jastiper `COMPLETED` dan `FAILED_EXPIRED`; tema gelap | Buka detail order terminal; periksa receipt/resi/bukti; coba aksi ubah status; buka di mobile 390px dan tema gelap; cek tombol yang tampil | Status terminal hanya bisa dilihat; receipt/resi/bukti order miliknya tampil sesuai hak; tidak ada tombol verify/complete/fail/assign; dark mode dan mobile layout AA/tanpa overflow; tombol aksi yang ada minimal 48px | P1 |

### 3.6 SA — Super Admin Platform

| ID | Referensi | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| SA-01 | PRD SA-01, SA-02, API §7.1 | Token Super Admin | Buat, ubah, aktifkan, dan suspend tenant; uji slug duplikat/terlarang; cek domain platform yang dibuat; buka daftar tenant | Tenant baru/ubah berhasil; slug unik dan valid; domain platform utama otomatis dibuat; suspend menonaktifkan akses storefront; aktivasi memulihkan; validasi 400/409; tidak ada 500 | P0 |
| SA-02 | PRD SA-03, SA-08, SA-09, D-07, API §7.1 | Tenant-a punya data order, QRIS, membership, domain | Buka detail tenant dan monitoring tenant; periksa tab domain/QRIS/anggota/ringkasan; coba aksi tulis order/QRIS dari halaman Super Admin | Detail menampilkan profil, domain, anggota, QRIS metadata saja, ringkasan order; custom domain read-only berlabel "Belum tersedia di MVP"; tidak ada file bukti bayar/bukti pembelian; tidak ada aksi verify/complete/fail/assign/ubah status order; upaya endpoint tulis → 403 | P0 |
| SA-03 | PRD SA-03, D-07, API §7.1 | Beberapa tenant dengan domain platform | Buka `/super-admin/domains`; cek daftar dan perilaku tambah custom domain; cek domain duplicate | Daftar domain menampilkan hostname, tenant, tipe, utama, status; hanya domain platform yang aktif; custom domain read-only/ditandai belum tersedia; tidak ada form/aksi tambah/verifikasi DNS di MVP; domain utama unik per tenant | P1 |
| SA-04 | PRD SA-04, API §7.2 | Token Super Admin, ada Toko aktif dan menu global | Buat, ubah, nonaktifkan Toko; buat menu global dengan Toko aktif; coba Toko nonaktif/tanpa Toko; buka storefront tenant yang menjual menu Toko tersebut | Toko dan menu global tersimpan sesuai validasi; menu global wajib Toko; nonaktifkan Toko menyembunyikan menu globalnya dari storefront/etalase; data order lama tidak berubah | P1 |
| SA-05 | PRD SA-05, API §7.2 | Menu global ada; Admin tenant punya etalase | Super Admin buat/ubah/nonaktifkan menu global; coba ubah menu custom tenant; ubah harga menu global lalu cek order lama | Hanya menu `GLOBAL` yang dapat dikelola Super Admin; `scope` tidak dapat diubah menjadi custom; menu nonaktif hilang dari storefront; perubahan harga hanya berlaku untuk order baru; order lama memakai snapshot | P1 |
| SA-06 | PRD SA-06, API §7.3 | Token Super Admin | Buat akun staff (default `MEMBER`), ubah nama/nomor HP/status; coba password pendek/email invalid; coba daftar publik; cek respons | Akun dibuat dengan validasi 400 bila invalid; default role `MEMBER`; status suspended memblokir login; tidak ada registrasi publik; `password_hash` tidak pernah muncul di list/detail/respons | P0 |
| SA-07 | PRD SA-07, API §7.3 | Token Super Admin; tenant-a/b; user Re-Jastiper dan Admin | Tambah membership Admin/Re-Jastiper; tambah Admin kedua di tenant yang sama; tambah Re-Jastiper yang sama ke dua tenant; remove membership dengan assignment aktif; coba email Super Admin sebagai anggota | Satu Admin Jastiper aktif per tenant (Admin kedua → 409); Re-Jastiper multi-tenant diizinkan; membership `REMOVED` dengan assignment aktif → 409; email Super Admin ditolak 409; membership lintas tenant tersimpan benar; tidak ada password hash | P0 |
| SA-08 | PRD SA-08, SA-10, API §7.4, PAGES §6.8 | Ada order lintas tenant dan assignment; order dengan bukti bayar dan bukti pembelian | Buka monitoring summary/orders; filter tenant/status/tanggal/cari; buka detail order lintas tenant; periksa field/URL file; coba buka URL file tanpa token pihak berhak; coba endpoint tulis order/QRIS/membership dari Super Admin | Summary menghitung lintas tenant; daftar/filter/pagination bekerja; detail hanya metadata dan status; tidak ada file bukti bayar/bukti pembelian yang diekspos dan file privat menolak akses tanpa otorisasi; tidak ada endpoint Super Admin untuk verify/complete/fail/assign/QRIS; percobaan aksi tulis → 403/404; tampilan read-only dengan banner | P0 |
| SA-09 | PRD §10, API §2.2 | Token Super Admin dan token role tenant | Super Admin panggil `/api/admin/*`, `/api/rejastiper/*`, `/api/admin/reports/summary`; Admin panggil `/api/super-admin/*`; Re-Jastiper panggil `/api/super-admin/*` | Semua kombinasi role lintas area → 403; tidak ada 500; tidak ada data berubah; route publik tetap bisa diakses sesuai aturan | P0 |
| SA-10 | PRD §8.4, PAGES §6, D-03 | Token Super Admin; viewport mobile/desktop; tema terang/gelap | Buka semua halaman Super Admin; cek sidebar/mobile nav, label read-only, label custom domain, tombol aksi; ganti tema dan reload | Semua route Super Admin dapat diakses; tidak ada tombol verifikasi/ubah status/assign/kelola QRIS; label custom domain "Belum tersedia di MVP"; read-only banner di monitoring/detail order; dark mode dan AA bekerja; tidak ada tautan mati/overflow | P1 |

### 3.7 UI — Desain NOTA, Tema, Aksesibilitas, dan Route

| ID | Referensi | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| UI-01 | PRD §8.5, D-04, D-05, PAGES §1.1 | Token NOTA sudah diimplementasikan; aplikasi berjalan | Inspeksi token storefront/backoffice (`data-surface`), warna, status, tipografi, dan font yang dimuat | Storefront memakai `data-surface="storefront"` dan backoffice `data-surface="backoffice"`; token semantik NOTA dipakai; font Plus Jakarta Sans dan JetBrains Mono dimuat lewat `next/font/google`; status order memakai teks + ikon dan token status; warna brand tenant memakai hasil `resolveTenantBrand()`; tidak ada token POS lama | P1 |
| UI-02 | PRD §8.5, D-03, PAGES §1.1 | Browser bisa mensimulasikan `prefers-color-scheme` | Buka storefront, login, select-tenant, tracking, dan backoffice tanpa pilihan tersimpan; ubah toggle tema; reload; buka tab baru; cek atribut `<html>` | Tema awal mengikuti preferensi sistem; `data-theme` dan `color-scheme` berubah benar; pilihan manual tersimpan di `localStorage` dan bertahan setelah reload; tidak ada flash tema; toggle tersedia di header/akun storefront dan topbar backoffice | P0 |
| UI-03 | PRD §8.5, D-03, D-04 | Token dark tersedia | Jalankan pemeriksaan kontras untuk pasangan teks/latar/border/focus/status di kedua tema; uji warna tenant terang dan gelap; buka gambar menu, QRIS, bukti bayar, bukti pembelian | Semua teks minimal 4.5:1 (teks besar minimal 3:1), border kontrol minimal 3:1, focus ring terlihat minimal 3:1; token dark terpisah, bukan hasil invert; brand tenant AA di kedua tema; gambar/QRIS/bukti tidak difilter; receipt PNG tetap template terang 720px | P0 |
| UI-04 | PRD §8.1, §8.2, D-02, PAGES §2, §4 | Aplikasi berjalan di 390px dan 1280px | Buka storefront dan backoffice di dua viewport; cek navigasi, sticky cart, bottom nav, sheet mobile, tabel, tombol sentuh, overflow | Storefront: header ringkas + sticky cart bar, tidak ada bottom tab bar. Backoffice: sidebar desktop dengan grup dan bottom nav 4 destinasi + sheet "Lainnya" di mobile; tabel menjadi kartu di bawah 768px; tidak ada overflow horizontal; target sentuh utama minimal 48px; fokus dan urutan navigasi masuk akal | P0 |
| UI-05 | PRD A-04, D-06, PAGES §2.4 | Order terverifikasi dan receipt PNG tersedia | Buka pratinjau/unduh receipt; bandingkan isi dengan order; ganti tema UI lalu buka receipt lagi; coba cetak/unduh PDF | Receipt berupa PNG, bukan PDF; kanvas acuan 720px tampilan terang; memuat item dengan harga menu dan fee jastip per unit terpisah, subtotal, total fee, grand total, nomor order, receipt, resi, status pembayaran; tidak berubah oleh tema UI; tombol unduh berfungsi | P0 |
| UI-06 | PRD §8.5, D-05, PAGES §8.3 | Data contoh tersedia | Periksa format uang, tanggal, telepon, nomor order/resi/receipt, istilah UI, dan font kode | Uang `Rp20.000` tanpa desimal; tanggal WIB; telepon tampil `0812-3456-7890` dan dikirim `+62...`; nomor order `ORD-YYYYMMDD-XXXXXX`, receipt `RCP-YYYYMMDD-XXXXXX`, resi `JST-YYYYMMDD-XXXXXX`; istilah Admin Jastiper/Re-Jastiper/Super Admin/Toko/tenant; tidak ada "Admin Toko", "POS", emoji, atau Lorem ipsum | P1 |
| UI-07 | PRD §8.5, PAGES §9 | Semua layar utama tersedia | Uji keyboard/tab/escape, label form, error `aria-describedby`/`aria-invalid`, gambar alt, heading, dialog, reduced motion, dan zoom | Fokus terlihat; urutan tab logis; semua input punya label terlihat; error terhubung ARIA; tombol ikon punya aria-label; dialog role/aria-modal, Escape menutup dan fokus kembali; `prefers-reduced-motion` mematikan transisi; heading tidak melompat; tidak ada `user-scalable=no`; tidak ada pelanggaran kontras AA | P1 |
| UI-08 | PRD §8.1, PAGES §2-§6 | Koneksi/server error dan data kosong dapat disimulasikan | Buka state kosong etalase, QRIS belum aktif, keranjang kosong, loading, gagal memuat, 401/403/404, submit ganda, tenant tidak tersedia | Setiap state menjelaskan penyebab dan langkah berikutnya; tombol submit loading/nonaktif; 404 lintas tenant generik tanpa data; 401 mengarah login; 403 pesan peran; tenant tidak tersedia halaman netral; tidak ada data palsu | P1 |
| UI-09 | PRD §8.5, PAGES §2.5, §4.3, §5.2, §6 | Order di pool, dialog admin, laporan, dan halaman read-only tersedia | Periksa halaman pool (PII), dialog verifikasi/assign/reject/fail, halaman laporan, halaman monitoring Super Admin, label custom domain, banner QRIS/etalase | Pool tidak menampilkan nama/HP/alamat customer; dialog meminta konfirmasi/alasan dan fokus terkunci; status terminal tidak menampilkan aksi ubah; laporan tampil sesuai D-09; monitoring memakai ReadOnlyBanner tanpa file bukti; label "Belum tersedia di MVP" tampil untuk custom domain | P1 |
| UI-10 | PRD §8.5, PAGES §7, AGENTS | Build/routing tersedia | Jalankan pemeriksaan tautan internal dan route manifest; buka semua route §7; cari route POS lama `/dashboard`, `/tenants`, `/pos`, `/dashboard/analytics` dan link marketplace | Semua route §7 ada sesuai peran/guard; tidak ada tautan internal mati; tidak ada route POS lama yang menjadi acuan; tidak ada halaman/tautan daftar atau pilih jastiper; middleware/matcher konsisten dengan route manifest | P1 |

### 3.8 XC — Cross-Cutting, Keamanan, dan Kontrak

| ID | Referensi | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| XC-01 | PRD §9, API §1.2, API §2 | Backend hidup tanpa token | Panggil semua endpoint terproteksi tanpa token dan dengan token rusak/expired; panggil endpoint publik hanya yang terdaftar; paksa error async pada handler | Endpoint terproteksi → 401/403 tanpa data dan tanpa 500/crash; endpoint publik tetap terbatas sesuai kontrak; error async ditangkap dan menjadi respons JSON; proses backend tetap hidup | P0 |
| XC-02 | API §1.2, PRD §9 | Backend hidup | Uji kontrak error untuk 400 validasi, 401, 403, 404 lintas tenant, 409 konflik, 413 file besar, 429 rate limit; periksa bentuk JSON dan pesan | Respons error konsisten `{success:false,error:{code,message,details}}` (atau kontrak setara yang ditetapkan); kode HTTP sesuai; pesan tidak membocorkan stack trace, SQL, token, atau keberadaan data tenant lain | P0 |
| XC-03 | PRD §7, DATA_MODEL §5, API §2.2 | Data dua tenant dan dua customer | Uji isolasi tenant pada seluruh tabel tenant-owned lewat endpoint yang memakainya: list, detail, update, delete/soft delete, report; kirim `tenantId` lain via query/body; pakai token customer/tracking tenant lain | Semua data dibatasi `tenant_id` aktif; body/query tenantId diabaikan nonton-SUPER_ADMIN; akses lintas tenant → 404 (atau 403 untuk role yang tak berhak); tidak ada kebocoran, tidak ada 500, tidak ada perubahan data | P0 |
| XC-04 | DATA_MODEL §4, API §5.4/§6 | Data uji dua tenant, dua Re-Jastiper, payment, QRIS | Uji transaksi: verify payment, klaim pool bersamaan, assign/reassign, proses sendiri, ganti QRIS, buat menu custom; ulangi untuk memicu pelanggaran unique | Semua transaksi atomik: sukses semua atau rollback semua; satu assignment `ACTIVE` per order; satu QRIS aktif per tenant; satu payment `SUBMITTED` dan satu `VERIFIED`; nomor order unik per tenant, resi/receipt unik global; konflik → 409; tidak ada data setengah jadi | P0 |
| XC-05 | PRD A-14, API §8, D-06 | Endpoint upload tersedia untuk QRIS, logo, bukti bayar, bukti pembelian | Unggah file valid tiap jenis (JPEG/PNG/WebP, PDF untuk bukti), file MIME palsu, ekstensi ganda, file > batas, nama file asli; coba akses file privat tanpa otorisasi | Validasi MIME dan magic bytes; batas ukuran 413; nama file acak tanpa data customer; bukti bayar/bukti pembelian disimpan privat dan hanya bisa diakses pihak berhak; QRIS/logo/gambar menu publik sesuai kontrak; path traversal ditolak; receipt tetap PNG bukan PDF | P0 |
| XC-06 | PRD §9, PRD A-14 | Data user, customer, token tersedia | Periksa semua respons API/UI yang memuat user, report, membership, order; coba ambil file privat tanpa sesi; cek log; start produksi tanpa `JWT_SECRET` | Tidak ada `password_hash` di respons maupun log; production tanpa `JWT_SECRET` gagal start tanpa fallback; token/JWT/secret tidak tampil di laporan/UI; PII customer hanya ke pihak berhak; file bukti tidak dapat diakses tanpa otorisasi | P0 |
| XC-07 | PRD §11 R-02, API §9, keputusan 13 | Seed data order `WAITING_PAYMENT` dan `PAYMENT_VERIFIED` | Tunggu lebih lama tanpa interaksi; cek job/endpoint notifikasi/callback; coba endpoint verifikasi otomatis | Tidak ada job auto-expire/pembatalan yang mengubah status order; tidak ada notifikasi WA/email yang dikirim; tidak ada callback QRIS dinamis/PJSP di MVP; order tetap di statusnya sampai Admin bertindak; endpoint terkait fitur lanjutan tidak tersedia/ditolak | P0 |
| XC-08 | PRD §11 R-04, API §5.5, API §7.4 | Admin tenant-a, Super Admin, dan data order lintas tenant | Uji laporan Admin dan monitoring Super Admin: akses role, filter, data PII, file bukti, endpoint mutasi | Laporan Admin hanya tenant sendiri, read-only, tanpa PII customer/menu/Toko; Super Admin monitoring read-only, tanpa file bukti; tidak ada endpoint mutasi laporan/monitoring; Re-Jastiper/Super Admin ditolak dari laporan Admin; query laporan kompatibel dengan SQLite harness | P0 |
| XC-09 | PRD §7, DATA_MODEL §3 | Order lama dengan snapshot menu, fee, Toko, QRIS, kontak | Ubah harga/nama menu, fee tenant, Toko, QRIS, dan kontak customer setelah order ada; buka order lama, receipt, tracking | Semua data order lama tetap memakai snapshot; tidak berubah karena perubahan master; receipt dan resi yang sudah terbit immutable; order baru memakai data terbaru; tidak ada perhitungan ulang yang mengubah total lama | P0 |
| XC-10 | PRD A-12, API §4, API §5.4 | Order terverifikasi dan order gagal verifikasi | Verifikasi banyak order bersamaan untuk memicu tabrakan nomor; periksa format nomor order/resi/receipt; periksa hash/access token; coba regenerate receipt | Nomor order unik per tenant, resi dan receipt unik global dengan format `ORD/JST/RCP-YYYYMMDD-XXXXXX`; retry tabrakan berhasil tanpa duplikasi; tidak ada receipt/resi sebelum verifikasi; access token order/tracking tidak disimpan plaintext atau tidak dapat ditebak; receipt tidak dapat diduplikasi menjadi dua record | P1 |
| XC-11 | PRD §7, §10, API §2.2 | Dua tenant, Admin A/B, Re-Jastiper multi-tenant, customer A/B | Matriks akses negatif lintas tenant untuk semua role: Admin A ke resource B, Re-Jastiper A ke B, customer A ke B, tracking token A di host B, Admin A ke report B, Super Admin write | Setiap upaya lintas tenant gagal dengan 404/403 sesuai kontrak; tidak ada data yang tampil atau berubah; tidak ada 500/crash; semua guard role dan tenant diuji lewat API dan UI | P0 |
| XC-12 | PRD §6.2, API §9 | Backend dan UI berjalan | Periksa keberadaan fitur lanjutan: generate QRIS PJSP, multi-QRIS aktif, callback dinamis, rekonsiliasi otomatis, notifikasi WA/email, rating, laporan per menu/Toko/tren/ekspor, multi-admin, dispute/refund, tambah custom domain, import CSV/Excel, auto-expiry, payout, akun customer global | Fitur lanjutan tidak tampil sebagai fitur aktif/wajib di MVP; endpoint/UI terkait tidak membuka akses atau menyesatkan; schema yang disiapkan (settlement_accounts, domains) tetap dormant; tidak ada test MVP yang bergantung pada fitur lanjutan | P1 |

### 3.9 BLD — Build, Migrasi, Harness, dan Sinkronisasi

| ID | Referensi | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| BLD-01 | PRD §12, AGENTS | Dependensi terpasang | Jalankan `tsc` paket bersama, typecheck backend, build dashboard dan storefront | Semua paket bersama compile; backend typecheck bersih; kedua Next.js app build sukses; tidak ada error tipe yang diabaikan; env contoh tidak membocorkan secret | P0 |
| BLD-02 | PRD §7, §12, DATA_MODEL | Kode hasil reset | Periksa schema Prisma, seed, route, dan halaman: `Restaurant`, `JastipRule*`, `ADMIN_TENANT`, `STAFF`, `apps/pos` POS flow, `PER_MULTIPLE` | Schema tunggal `packages/shared-types/prisma/schema.prisma` sesuai DATA_MODEL; tidak ada model/role/route POS lama sebagai sumber produk; seed konsep baru dibuat; apps/pos sudah diganti storefront atau tidak lagi menjadi route acuan | P0 |
| BLD-03 | PRD §12, AGENTS | Harness sudah direset | Jalankan `pnpm harness` untuk layer build, links, web, api, design; ulangi tanpa `--skip-build`; periksa file temp | Semua layer sesuai kontrak baru (bukan test POS lama); route manifest dan link check mencakup route §7; API test memakai SQLite temp dan seed konsep baru; design test memeriksa token NOTA + dark mode + mockup/report; temp schema/DB dibersihkan di `finally`; tidak ada proses menggantung | P0 |
| BLD-04 | PRD §8.5, PAGES §7, DESIGN NOTA | Dokumen, token, dan mockup tersedia | Cek versi/tanggal sinkron `DESIGN.md` NOTA dan token/mockup; `design/check.mjs`; cek route mockup terhadap PAGES §7; cek link dokumen | `design/check.mjs` lulus untuk kontras AA light/dark, link/anchor, screenshot 390/1280 tanpa overflow/gambar rusak/console error/target sentuh; mockup `/admin/reports` dan state dark mode tersedia; tidak ada rujukan dokumen konsep lama; route mockup konsisten dengan PAGES §7 | P1 |

---

## 4. Matriks Cakupan Status Order

| Dari | Ke | Pelaku | Test case |
|---|---|---|---|
| — | `WAITING_PAYMENT` | Customer/guest | `SF-04`, `SF-07` |
| `WAITING_PAYMENT` | `PAYMENT_VERIFIED` | Admin Jastiper | `ADM-07`, `ADM-08` |
| `WAITING_PAYMENT` | `WAITING_PAYMENT` (tolak bayar) | Admin Jastiper | `SF-10`, `ADM-09` |
| `WAITING_PAYMENT` | `FAILED_EXPIRED` | Admin Jastiper | `ADM-15` |
| `PAYMENT_VERIFIED` | `READY_TO_PROCESS` | Admin Jastiper | `ADM-10` |
| `PAYMENT_VERIFIED` | `FAILED_EXPIRED` | Admin Jastiper | `ADM-15` |
| `READY_TO_PROCESS` | `IN_PROCESS` | Admin `SELF` atau Re-Jastiper assignee | `ADM-12`, `RJ-07` |
| `READY_TO_PROCESS` | `READY_TO_PROCESS` (assign/reassign) | Admin Jastiper | `ADM-11` |
| `READY_TO_PROCESS` | `READY_TO_PROCESS` (klaim pool) | Re-Jastiper | `RJ-05` |
| `READY_TO_PROCESS` | `FAILED_EXPIRED` | Admin Jastiper | `ADM-15` |
| `IN_PROCESS` | `PURCHASE_PROOF_UPLOADED` | Pelaksana assignee aktif | `ADM-13`, `RJ-08` |
| `IN_PROCESS` | `FAILED_EXPIRED` | Admin Jastiper | `ADM-15` |
| `PURCHASE_PROOF_UPLOADED` | `COMPLETED` | Admin Jastiper | `ADM-14` |
| `PURCHASE_PROOF_UPLOADED` | `FAILED_EXPIRED` | Admin Jastiper | `ADM-15` |
| `COMPLETED` / `FAILED_EXPIRED` | — | Tidak ada | `ADM-14`, `ADM-15`, `XC-07` |

---

## 5. Catatan Eksekusi dan Risiko Awal

1. **Kontrak API laporan**: `GET /api/admin/reports/summary` adalah kontrak baru
   dari D-01. Bila implementasi memilih bentuk respons slightly berbeda, kontrak
   `docs/API.md` §5.5 wajib diperbarui lebih dulu dan test case disesuaikan.
2. **Dark mode**: keberhasilan tidak cukup dari toggle terlihat. Wajib ada bukti
   kontras AA untuk pasangan teks, border kontrol, fokus, status, dan brand tenant
   di kedua tema, serta bukti tidak ada flash saat reload.
3. **Desain NOTA**: mockup dan token berada di branch designer. Test case UI
   mengecek implementasi nyata di storefront/backoffice, bukan sekadar file
   mockup. Bila mockup belum menyertakan dark mode atau `/admin/reports` versi
   final, `BLD-04` gagal sampai diselaraskan.
4. **SQLite harness**: `XC-04` bagian partial unique dan klaim pool harus diuji di
   PostgreSQL staging; di harness SQLite, pastikan aturan aplikasi tetap menjaga
   transaksi dan mengembalikan 409.
5. **Keamanan**: jangan menempel token, secret, password, atau data pribadi nyata
   ke laporan QA. Gunakan data uji dan `file:line` untuk temuan.
6. **Fitur lanjutan**: temuan pada fitur di luar MVP dicatat sebagai backlog/issue
   lanjutan, bukan kegagalan blocker MVP, kecuali fitur tersebut membuka celah
   keamanan atau melanggar isolasi tenant.

Dokumen ini disusun oleh pm / QA. Perubahan kontrak produk wajib memperbarui
`PRD.md`, dokumen turunan, dan test case ini dalam perubahan yang sama.
