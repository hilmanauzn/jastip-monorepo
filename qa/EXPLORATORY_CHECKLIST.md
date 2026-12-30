# Exploratory Testing Checklist — Platform Jastip Multi-Tenant White-Label

**Status**: Siap dipakai saat implementasi dan desain terintegrasi  
**Tanggal**: 2026-12-30  
**Pemilik**: pm / QA  
**Kontrak**: `PRD.md` v2.1, `docs/API.md`, `docs/PAGES.md`, `docs/DATA_MODEL.md`, `TEST_CASES.md`, keputusan D-01..D-09

Dokumen ini melengkapi E2E Playwright di `qa/e2e/`. Fokusnya eksplorasi manual
yang terarah, bukan mengganti 102 test case formal di `TEST_CASES.md`.

---

## 1. Persiapan dan Aturan Bukti

- **Build yang diuji**: catat branch dan commit SHA aplikasi yang berjalan. PM
  hanya menguji worktree/branch yang sudah terintegrasi; jangan mengubah kode
  produk atau desain dari task ini.
- **Environment**:
  - URL storefront, backoffice, API, tenant slug, dan akun uji dari environment
    staging/lokal (lihat `qa/e2e/.env.example`).
  - Browser: Chromium (Playwright) untuk E2E; exploratory manual boleh Chromium
    + Firefox/WebKit bila tersedia.
  - Viewport minimal: mobile 390x844 dan desktop 1280x900.
  - Tema: terang dan gelap; preferensi sistem dan pilihan manual.
- **Data uji**:
  - gunakan nama customer unik berawalan `QA-`, nomor HP unik, dan catatan
    unik untuk menelusuri order;
  - untuk upload pakai gambar kecil valid, file tipe salah, dan file > batas;
  - jangan memakai data pelanggan nyata atau secret produksi.
- **Bukti wajib** untuk setiap temuan:
  - screenshot layar (atau video/trace Playwright);
  - URL + role/akun + langkah singkat;
  - output console/network relevan (jangan tutup secret/token);
  - hasil API/log backend bila ada;
  - nama file bukti disimpan di `qa/reports/` atau folder bukti yang disepakati.
- **Format laporan temuan**:

```text
ID: QA-001
Judul: <ringkasan masalah>
Severity: Blocker | Major | Minor | Cosmetic
Environment: <URL, browser, viewport, tema>
Akun/role: <role dan tenant>
Build: <branch@sha>
Prasyarat: <data/state>
Langkah:
  1. ...
  2. ...
Expected: <perilaku sesuai PRD/docs>
Actual: <perilaku teramati>
Bukti: <path screenshot/video/trace/log>
Reproducible: Selalu / Sering / Kadang / Sekali
Test case terkait: <ID TEST_CASES.md>
Catatan/dugaan penyebab: <opsional>
```

- **Severity**:
  - **Blocker**: kebocoran data lintas tenant, auth bypass, uang/status order
    salah, receipt/resi gagal terbit, PII pool bocor, aplikasi crash, dark mode
    tidak dapat dipakai, route/laporan MVP hilang.
  - **Major**: alur utama tersendat, validasi gagal, bukti upload tidak bisa
    diakses pihak berhak, laporan salah hitung, kontras AA gagal luas.
  - **Minor**: label/UX membingungkan, format tidak konsisten, edge state
    kurang jelas, validasi pesan kurang tepat.
  - **Cosmetic**: cacat visual kecil tanpa menghalangi tugas.
- Jangan mengubah data produksi atau menghapus data tanpa izin Bos. Test yang
  memutasi data (klaim pool, ganti QRIS, ubah fee, invite user) hanya di
  environment uji.

---

## 2. Cakupan E2E Playwright yang Tersedia

| Spec | Area | Butuh kredensial/data |
|---|---|---|
| `01-smoke.spec.mjs` | Storefront/backoffice hidup, mobile overflow, guard anonim | URL saja |
| `02-auth-rbac.spec.mjs` | Login Admin/Re-Jastiper/Super Admin, password salah, pilih tenant, guard role | Kredensial akun |
| `03-storefront-order.spec.mjs` | Guest checkout, QRIS, unggah bukti, verifikasi Admin, receipt PNG, tracking | Admin + seed menu/QRIS |
| `04-admin-reports.spec.mjs` | Route Admin, laporan D-01/D-09, validasi tanggal, QRIS tanpa generate | Admin |
| `05-rejastiper-pool.spec.mjs` | Pool tanpa PII, guard role, klaim/mulai/unggah bukti opsional | Re-Jastiper; `QA_CLAIM_POOL=1` untuk mutasi |
| `06-superadmin.spec.mjs` | Domain read-only, monitoring read-only, guard role | Super Admin |
| `07-theme-a11y.spec.mjs` | Dark mode, toggle persist, kontras token, label form, overflow | Admin untuk backoffice |
| `08-api-smoke.spec.mjs` | Endpoint terproteksi menolak anonim, resolusi host tenant | API + `QA_TENANT_HOST` opsional |

Catatan: hasil `skip` karena environment belum lengkap dilaporkan sebagai
`belum diuji`, bukan `lulus`. Bila test gagal karena selector berbeda dari
kontrak, tentukan apakah itu defect UI atau script perlu disesuaikan; jangan
langsung melemahkan assertion tanpa mencatat alasan.

---

## 3. Charter Exploratory

Setiap charter timebox 30–45 menit. Gunakan heuristik **SFDPOT** (Structure,
Function, Data, Platform, Operations, Time) dan **FEW HICCUPS** (Familiar,
Edge, Wrong, Missing, Extra, Repeated, Interrupted, Concurrent, Slow, Shared).
Tandai temuan dengan ID `QA-###`.

### CH-01 — Customer Storefront dan Checkout

**Misi**: temukan masalah pada perjalanan customer dari host tenant sampai
order berbayar, terutama transparansi harga dan state yang membingungkan.

**Data/role**: guest, customer akun; tenant dengan beberapa Toko, menu custom,
menu tidak tersedia; QRIS aktif dan nonaktif.

Checklist:

- [ ] Buka storefront via host tenant yang benar. Pastikan hanya brand/menu
      tenant itu yang tampil; tidak ada daftar jastiper, pilih jastiper, atau
      tautan lintas tenant.
- [ ] Periksa tampilan harga: harga menu dan fee jastip tampil sebagai dua
      informasi terpisah di katalog, keranjang, checkout, order, tracking, dan
      receipt; bukan satu harga gabungan.
- [ ] Ubah qty 1, 2, 5, lalu hapus item. Subtotal menu, total fee, dan grand total
      berubah sesuai perhitungan server; tidak ada selisih pembulatan.
- [ ] Tambah item sampai keranjang banyak; refresh halaman; buka tab baru; cek
      keranjang tidak hilang atau korup.
- [ ] Cari menu dengan kata kunci, filter Toko/kategori, kosongkan hasil, dan
      hapus filter. Pastikan empty state jujur.
- [ ] Coba checkout sebagai guest: nama, HP dengan format `0812...`, HP `+62...`,
      HP dengan spasi/tanda hubung, HP tidak valid, catatan kosong/panjang.
- [ ] Periksa pesan error field dan fokus input; submit ganda cepat tidak
      membuat dua order.
- [ ] Buka order setelah checkout: status Menunggu Pembayaran, QRIS snapshot,
      instruksi, nominal, tombol unduh/simpan QRIS. Ganti QRIS tenant lalu buka
      order lama: QRIS lama harus tetap dipakai.
- [ ] Unggah bukti bayar: gambar valid, file bukan gambar, file terlalu besar,
      nama pengirim kosong/aneh, catatan. Cek error, loading, dan retry.
- [ ] Tutup tab di tengah upload lalu buka lagi. Cek tidak ada order ganda atau
      payment stuck tanpa alasan.
- [ ] Simulasikan QRIS belum aktif. Storefront tetap bisa dilihat, checkout
      dikunci dengan pesan jelas, bukan error 500.
- [ ] Kunjungi URL `/order/<token>` dengan token salah, token tenant lain, dan
      setelah keluar; pastikan 404/generic dan tidak ada data order orang lain.
- [ ] Cek state tenant nonaktif/domain tidak dikenal: halaman netral tanpa data.

**Kaitan test case**: `SF-01`..`SF-10`, `SF-15`..`SF-18`, `TNT-02`.

### CH-02 — Admin Jastiper: Order, Verifikasi, dan Fulfillment

**Misi**: cari kesalahan status, transaksi tidak atomik, atau UI yang
memungkinkan aksi tidak sah pada order.

**Data/role**: Admin tenant-a; order di tiap status; Re-Jastiper aktif/nonaktif;
flag assign manual/pool klaim aktif/nonaktif.

Checklist:

- [ ] Verifikasi pembayaran dari payment `SUBMITTED`. Periksa urutan: payment
      terverifikasi, status Pembayaran Diverifikasi, receipt PNG + resi terbit,
      timeline bertambah, tombol verifikasi hilang/tidak bisa diulang.
- [ ] Klik verifikasi dua kali cepat atau buka dua tab. Pastikan hanya satu
      receipt dan satu resi; permintaan kedua ditolak 409, bukan duplikat/crash.
- [ ] Tolak bukti bayar tanpa alasan dan dengan alasan. Alasan tampil ke customer;
      status order tetap Menunggu Pembayaran; customer bisa unggah ulang.
- [ ] Tandai Siap Diproses hanya dari Pembayaran Diverifikasi. Coba dari status
      lain lewat UI dan langsung ke endpoint.
- [ ] Assign manual: pilih Re-Jastiper aktif; reassign ke Re-Jastiper lain;
      matikan flag assign; coba user tenant lain/nonaktif. Pastikan assignment
      lama dilepas dan hanya satu assignment aktif.
- [ ] Proses sendiri: buat assignment `SELF`, unggah bukti pembelian, periksa
      status menjadi Bukti Pembelian Diunggah; selesaikan; cek assignment
      selesai dan terminal tidak bisa diubah.
- [ ] Coba unggah bukti pembelian pada order yang di-assign ke Re-Jastiper dan
      sebaliknya; pastikan tombol/endpoint menurut assignment.
- [ ] Tandai Gagal/Kadaluarsa dari tiap status non-terminal, dengan/tanpa alasan;
      cek assignment dilepas, alasan tampil ke customer, status terminal.
- [ ] Biarkan order Menunggu Pembayaran dalam waktu lama; pastikan tidak ada job
      otomatis yang membatalkannya.
- [ ] Ganti QRIS aktif; cek riwayat, aktifkan kembali QRIS lama, dan pastikan
      order lama tidak berubah.
- [ ] Ubah fee jastip, nama brand, kontak, dan flag fulfillment; cek order lama
      tetap snapshot, order baru memakai nilai baru.
- [ ] Tambah menu global ke etalase, hapus, ubah urutan/ketersediaan; buat menu
      custom terkait Toko dan standalone; coba input invalid.
- [ ] Tambah Re-Jastiper baru/existing; coba duplikat email, email Super Admin,
      suspend/hapus saat punya assignment aktif. Periksa tidak ada password hash
      di respons dan tidak ada notifikasi email/WA terkirim.

**Kaitan test case**: `ADM-01`..`ADM-16`, `XC-04`, `XC-09`.

### CH-03 — Re-Jastiper Multi-Tenant dan Pool Klaim

**Misi**: cari kebocoran tenant/PII, race klaim, atau akses role yang salah.

**Data/role**: Re-Jastiper member tenant-a dan tenant-b; order pool di tenant-a;
assignment manual di tenant-b.

Checklist:

- [ ] Login Re-Jastiper multi-tenant: daftar membership benar, pilih tenant-a,
      dashboard menampilkan data tenant-a saja.
- [ ] Pindah ke tenant-b lewat `/select-tenant`; cek halaman/pool/order berubah
      ke tenant-b; buka URL order tenant-a dengan token tenant-b → 404.
- [ ] Buka pool tenant-a: cek hanya order `READY_TO_PROCESS` tanpa assignment.
      Nama, nomor HP, alamat customer tidak tampil di UI maupun JSON API.
- [ ] Klaim pool dari dua tab/dua akun bersamaan. Satu berhasil, satu mendapat
      pesan 409 yang jelas; tidak ada dua assignment aktif.
- [ ] Setelah klaim, cek kontak customer tampil ke pemilik order; cek Re-Jastiper
      lain tidak bisa membuka detail.
- [ ] Mulai proses, unggah bukti pembelian, unggah bukti tambahan, dan lihat
      status terminal. Pastikan tidak ada tombol verifikasi/assign/selesai/gagal.
- [ ] Coba panggil endpoint Admin/Super Admin dengan token Re-Jastiper; coba
      akses `/admin/reports`; pastikan ditolak 403/404 tanpa data.
- [ ] Matikan `allow_pool_claim`: pool hilang/diberi info; endpoint klaim ditolak;
      order manual tetap berfungsi.
- [ ] Periksa peringatan privasi saat unggah bukti pembelian; cek bukti tidak
      dapat diakses URL publik tanpa otorisasi.
- [ ] Ganti tema terang/gelap pada halaman pool/order; cek kontras dan tidak ada
      overflow di 390px.

**Kaitan test case**: `RJ-01`..`RJ-10`, `XC-03`, `XC-11`.

### CH-04 — Super Admin, Tenant, Domain, dan Monitoring

**Misi**: pastikan Super Admin hanya mengelola platform, tidak bisa mengubah
operasional tenant, dan tidak melihat file sensitif.

**Data/role**: Super Admin; dua tenant; staf; domain.

Checklist:

- [ ] Buat tenant baru dengan slug unik; coba slug duplikat, slug terlarang,
      nama kosong; cek domain platform dibuat otomatis dan unik.
- [ ] Aktifkan/suspend tenant; cek storefront tenant nonaktif 404 dan admin
      tenant tidak bisa mengakses data saat suspended.
- [ ] Buka detail tenant: tab profil, domain, anggota, QRIS metadata, monitoring.
      Custom domain berlabel "Belum tersedia di MVP" dan tidak ada aksi tambah.
- [ ] CRUD Toko dan menu global; nonaktifkan Toko dan cek menu hilang dari
      storefront; coba ubah menu custom milik tenant (harus ditolak).
- [ ] Buat user staff, ubah status; coba registrasi publik; cek password hash
      tidak pernah tampil.
- [ ] Tambah membership Admin kedua di tenant yang sama (harus 409), Re-Jastiper
      multi-tenant (boleh), hapus membership dengan assignment aktif (409).
- [ ] Buka monitoring: filter tenant/status/tanggal/cari; detail order hanya
      metadata; file bukti bayar/pembelian tidak terekspos; tidak ada tombol
      verifikasi/status/assign/QRIS.
- [ ] Coba panggil endpoint tulis Admin/Re-Jastiper/Super Admin langsung dengan
      token Super Admin; pastikan 403 dan data tidak berubah.
- [ ] Cek tema gelap, overflow mobile, dan semua tautan Super Admin.

**Kaitan test case**: `SA-01`..`SA-10`, `TNT-05`, `XC-03`, `XC-06`.

### CH-05 — Desain NOTA, Dark Mode, dan Aksesibilitas

**Misi**: memastikan desain NOTA dan dark mode bukan sekadar tampilan, tetapi
memenuhi keterbacaan, konsistensi, dan aksesibilitas.

**Data/role**: storefront publik, login, dashboard Admin/Re-Jastiper/Super Admin;
browser dengan `prefers-color-scheme` terang/gelap.

Checklist:

- [ ] Periksa identitas NOTA: pemisah putus-putus antara harga menu dan fee
      jastip, kode monospaced untuk nomor order/resi/receipt, label status teks +
      ikon, tidak ada warna status sebagai satu-satunya penanda.
- [ ] Cek token `data-surface="storefront"` dan `data-surface="backoffice"` di
      halaman yang tepat; backoffice tidak memakai warna brand tenant untuk
      area operasional.
- [ ] Ganti tema terang/gelap di storefront, login, select-tenant, tracking, dan
      semua dashboard. Pilihan bertahan setelah reload dan tidak ada flash tema.
- [ ] Uji kontras teks, border kontrol, focus ring, dan status di kedua tema;
      pastikan tidak ada elemen yang hilang/terbaca samar hanya di satu tema.
- [ ] Cek foto menu, QRIS, bukti bayar, dan bukti pembelian tidak terfilter
      warna tema; receipt PNG tetap template terang 720px.
- [ ] Uji keyboard penuh: Tab urut, fokus terlihat, Enter/Space mengaktifkan,
      Escape menutup dialog, fokus kembali ke pemicu, tidak ada focus trap bocor.
- [ ] Uji pembaca layar/aks names: label input, `aria-describedby` error,
      `aria-invalid`, tombol ikon punya nama, gambar punya alt, satu `h1`.
- [ ] Cek `prefers-reduced-motion`: transisi nol; tidak ada animasi loop.
- [ ] Uji viewport 320px, 390px, 768px, 1280px: tidak ada overflow horizontal,
      tabel berubah kartu, tombol sentuh ≥48px (44px untuk kontrol kompak).
- [ ] Uji header storefront D-02: ringkas, tautan Lacak/Akun, sticky cart bar,
      tidak ada bottom tab bar; backoffice mobile bottom nav 4 destinasi + sheet.
- [ ] Cek format uang `Rp20.000`, tanggal WIB, telepon, nomor order/resi/receipt,
      istilah (Admin Jastiper, bukan Admin Toko), tidak ada emoji/Lorem ipsum.

**Kaitan test case**: `UI-01`..`UI-10`, `SF-16`, `SF-17`, `D-02`..`D-06`.

### CH-06 — Keamanan, Isolasi Tenant, dan Abuse

**Misi**: mencoba melewati batas tenant/role dan menyalahgunakan input.

**Data/role**: dua tenant, Admin A/B, Re-Jastiper multi-tenant, customer A/B,
token tracking, token order.

Checklist:

- [ ] Uji IDOR: ganti ID order/payment/receipt/assignment/proof/customer/menu/
      QRIS/tenant di URL dan body ke milik tenant lain. Semua 404/403 tanpa data.
- [ ] Kirim `tenantId` tenant lain di query/body; pastikan diabaikan untuk staff
      tenant dan tidak membuka data.
- [ ] Tukar token: customer → staff, staff → customer, Re-Jastiper → Admin,
      Admin → Super Admin, anonim → semua endpoint. Pastikan 401/403, tidak 500.
- [ ] Uji tracking: token tracking beda tenant, nomor HP salah, tebak nomor HP
      berulang (rate limit 429), resi milik orang lain.
- [ ] Uji upload: file `.exe` dengan nama `.jpg`, MIME palsu, path traversal,
      file sangat besar, nama file berisi data pribadi. Pastikan ditolak/aman.
- [ ] Cek URL file bukti bayar/bukti pembelian tanpa sesi; coba tebak nama file;
      pastikan tidak dapat diakses publik.
- [ ] Cek respons error tidak memuat stack, SQL, path server, token, atau
      password hash; cek log tidak membocorkan secret/PII.
- [ ] Cek tidak ada endpoint/UI marketplace, daftar tenant publik, pilih
      jastiper, auto-expiry, notifikasi WA/email, generate QRIS, atau custom
      domain aktif di MVP.
- [ ] Cek fitur lanjutan yang disiapkan di schema (`settlement_accounts`,
      `domains` custom) tidak membuka akses/aksi tanpa fitur.

**Kaitan test case**: `XC-01`..`XC-12`, `AUTH-08`..`AUTH-12`, `TNT-03`..`TNT-07`.

### CH-07 — Laporan Admin, Statistik, dan Konsistensi Data

**Misi**: pastikan laporan D-01/D-09 benar, terisolasi, dan tidak membuka scope
lanjutan.

**Data/role**: Admin tenant-a/b; order di 7 status dengan tanggal berbeda;
Re-Jastiper dengan assignment selesai/aktif; assignment `SELF`.

Checklist:

- [ ] Buka `/admin/reports`; cek kartu/jumlah order per status dibandingkan data
      order manual di tenant yang sama.
- [ ] Filter rentang tanggal batas awal/akhir, rentang kosong, dari > sampai,
      format invalid, dan tanggal kosong/default; cek validasi 400 dan empty
      state jujur.
- [ ] Cek nilai order selesai dan total fee jastip hanya dari order `COMPLETED`
      dalam rentang; bandingkan dengan snapshot order.
- [ ] Cek tabel performa Re-Jastiper: selesai, aktif, terakhir aktif; cocokkan
      dengan order/assignment; akun Re-Jastiper tanpa order tampil nol.
- [ ] Cek baris Admin sendiri (`SELF`) tidak tercampur sebagai Re-Jastiper.
- [ ] Pastikan tidak ada menu terlaris/filter Toko/ekspor/tren di MVP; tidak ada
      PII customer (nama, HP, alamat) di respons/UI.
- [ ] Akses laporan dengan role Re-Jastiper dan Super Admin; pastikan ditolak,
      bukan menampilkan data.
- [ ] Bandingkan laporan tenant-a dan tenant-b: tidak ada data silang.

**Kaitan test case**: `ADM-17`, `ADM-18`, `XC-08`.

### CH-08 — Receipt, Resi, Tracking, dan File

**Misi**: cari masalah pada bukti transaksi yang menjadi pegangan customer.

**Data/role**: order `PAYMENT_VERIFIED`/`PURCHASE_PROOF_UPLOADED`/`COMPLETED`;
customer guest/login; token tracking; admin.

Checklist:

- [ ] Setelah verifikasi, pastikan receipt PNG bisa diunduh dari order dan
      tracking; bukan PDF; nama file `.png`; isi memuat nomor receipt/resi,
      item, harga menu/fee terpisah, total, dan QRIS/payment yang benar.
- [ ] Cek receipt tetap tersedia setelah refresh, ganti tema, pindah device,
      dan tidak berubah setelah katalog/fee diubah.
- [ ] Cek nomor resi unik dan format `JST-YYYYMMDD-XXXXXX`; order number
      `ORD-...`; receipt `RCP-...`; tidak ada nomor sama pada dua order.
- [ ] Buka tracking dari link unik dan dari `/track` dengan resi + nomor HP.
      Cek verifikasi nomor tanpa OTP; nomor salah generik; rate limit 429;
      token tracking kedaluwarsa setelah ±30 menit.
- [ ] Di tracking, cek timeline status, receipt, resi, gambar bukti pembelian
      dengan peringatan privasi; hanya bukti order itu.
- [ ] Buka tracking order `FAILED_EXPIRED`; alasan gagal tampil; tidak ada data
      order lain.
- [ ] Cek akses receipt/tracking oleh customer lain, Re-Jastiper bukan assignee,
      Super Admin monitoring, dan anonim; semua sesuai izin, tidak ada bocor.
- [ ] Simulasikan kegagalan pembuatan receipt saat verifikasi; transaksi
      rollback dan Admin bisa mencoba lagi tanpa data setengah jadi.

**Kaitan test case**: `SF-11`..`SF-13`, `ADM-07`, `ADM-08`, `XC-05`, `XC-09`, `XC-10`.

---

## 4. Urutan Eksekusi yang Disarankan

1. **Persiapan environment**: pastikan branch terintegrasi, URL, seed/fixture,
   akun uji, QRIS aktif, menu etalase, dan data multi-tenant tersedia.
2. **Jalankan E2E**: `./qa/e2e/run.sh`; simpan `qa/reports/e2e/results.json`.
3. **Menjalankan E2E tidak lengkap**: catat test yang `skip`/gagal karena
   prasyarat environment sebagai `terblokir`/`belum diuji`, bukan lulus.
4. **Exploratory**: jalankan charter CH-01..CH-08 sesuai prioritas; minimal
   CH-01, CH-02, CH-05, CH-06 untuk gate MVP.
5. **Triage temuan**: masukkan ke format laporan, tentukan severity, cek apakah
   duplikat temuan lain. Jangan memperbaiki kode produk dari task ini.
6. **Laporan akhir ke Rani/fullstack**: ringkasan lulus/gagal/skip, daftar
   blocker/major, path bukti, test case terkait, dan rekomendasi keputusan.

## 5. Gate Blocker MVP

MVP tidak boleh disebut lulus bila salah satu masih terjadi:

- ada kebocoran data/aksi lintas tenant atau role;
- customer/guest tidak bisa menyelesaikan order sampai receipt+resi dan tracking;
- verifikasi pembayaran menghasilkan data tidak konsisten atau receipt/resi
  ganda/hilang;
- Re-Jastiper bisa membaca PII customer dari pool sebelum klaim;
- klaim pool bersamaan menghasilkan dua assignment aktif;
- dark mode tidak memenuhi kontras AA atau tidak bisa dipakai di storefront
  maupun backoffice;
- `/admin/reports` tidak menampilkan data sesuai D-09 atau membocorkan PII;
- fitur lanjutan terbuka sebagai fitur aktif tanpa keputusan produk;
- aplikasi crash/500 pada input wajar atau alur utama.

## 6. Exit Criteria Laporan QA

- Semua spec Playwright yang relevan dijalankan dan hasilnya tercatat.
- Test yang terblokir dicatat sebabnya dan apa yang dibutuhkan.
- Semua temuan Blocker/Major punya bukti dan langkah reproduksi.
- Ringkasan disampaikan ke Rani/fullstack tanpa mengubah kode produk/desain.
- Setelah perbaikan dari tim, QA menjalankan ulang minimal test/spec yang gagal
  dan regresi terdekat.
