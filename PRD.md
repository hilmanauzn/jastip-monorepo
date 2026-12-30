# PRD — Platform Jastip Multi-Tenant White-Label

**Status**: Final v2.1 — disetujui Bos; termasuk desain NOTA, laporan MVP, dan dark mode  
**Tanggal**: 2026-12-30  
**Pemilik**: pm / QA  
**Menggantikan**: dokumen konsep lama POS resto multi-tenant (sudah dihapus dari branch ini)  
**Sumber kebenaran**: Brief reset Bos, 13 keputusan terkunci, dan dokumen turunan di bawah.

> **Konsep baru, bukan marketplace.** Platform tidak menampilkan daftar publik jastiper.
> Customer tidak memilih jastiper. Setiap Admin Jastiper punya tenant, domain
> sendiri, dan storefront white-label. Customer datang langsung ke domain tenant.

---

## Peta Dokumen

| Dokumen | Isi | Status |
|---|---|---|
| `PRD.md` (dokumen ini) | Kebutuhan produk, peran, alur, status, izin, MVP, risiko, teknologi | Aktif (Final v2.1) |
| `docs/DATA_MODEL.md` | Struktur data lengkap, relasi, unique constraint, isolasi tenant | Aktif (Final v2.1) |
| `docs/API.md` | Rancangan endpoint, tenant resolution, kontrak error | Aktif (Final v2.1) |
| `docs/PAGES.md` | Rancangan halaman/dashboard per role (mobile-first) | Aktif (Final v2.1) |
| `STATUS.md` | Status faktual proyek saat ini | Aktif |
| `README.md` | Pintu masuk repo dan peta dokumen | Aktif |
| `QUICK_REFERENCE.md` | Ringkasan istilah, status, dan tautan dokumen | Aktif |

Dokumen dan artefak konsep lama POS resto sudah dihapus dari branch ini pada
2026-12-30. Test case final, desain, dan mockup baru disusun setelah PRD disetujui.

---

## 1. Ringkasan Konsep Produk

Platform ini adalah saas multi-tenant white-label untuk usaha jastip makanan viral
Bandung. Setiap Admin Jastiper mendaftar sebagai satu tenant dengan brand sendiri,
subdomain platform sendiri, dan storefront sendiri. Customer membuka domain tenant
tersebut, memilih menu dari katalog toko yang dijual tenant, lalu checkout dengan
harga menu ditambah fee jastip per item yang diatur Admin Jastiper. Customer membayar
lewat QRIS statis milik Admin Jastiper tenant, bukan QRIS toko. Admin Jastiper
memverifikasi pembayaran secara manual. Sistem lalu membuat receipt dan satu nomor
resi otomatis. Order dikerjakan oleh Admin Jastiper sendiri atau oleh Re-Jastiper
yang di-assign manual atau mengklaim pool order. Pelaksana mengunggah bukti pembelian,
dan customer memantau status lewat link unik, nomor resi, dan verifikasi nomor HP.
Super Admin mengelola tenant, domain, katalog toko/menu global, user, dan monitoring
platform. Platform bukan marketplace: tidak ada halaman publik daftar jastiper dan
tidak ada fitur customer memilih jastiper.

### 1.1 Istilah Wajib

| Istilah | Arti |
|---|---|
| **Admin Jastiper** | Pemilik dan operator satu tenant jastip. Mengatur storefront, fee, QRIS, order, dan pembayaran tenant. Jangan memakai istilah "Admin Toko". |
| **Re-Jastiper** | Pelaksana order opsional. Satu akun bisa menjadi anggota beberapa tenant. Bisa menerima assign manual atau mengklaim pool order di tenant aktif. |
| **Super Admin** | Operator platform. Mengelola tenant, domain, katalog toko/menu global, user, dan monitoring. Tidak mengerjakan order tenant. |
| **Customer** | Pembeli di storefront tenant. Bisa guest checkout atau membuat akun customer. |
| **Toko** | Merchant/outlet sumber menu di katalog global. Toko tidak perlu QRIS dan tidak mengelola order. |
| **Tenant** | Satu brand usaha jastip milik Admin Jastiper, dengan domain, storefront, katalog etalase, dan QRIS sendiri. |
| **Storefront** | Halaman publik tenant yang diakses customer lewat subdomain tenant. |
| **Receipt** | Bukti pembayaran yang dibuat sistem otomatis setelah Admin Jastiper memverifikasi pembayaran. |
| **Resi** | Satu nomor resi per order yang terbit saat pembayaran diverifikasi. Dipakai untuk tracking dan referensi unggah bukti pembelian. |
| **Bukti bayar** | Gambar bukti transfer/pembayaran QRIS yang diunggah customer. |
| **Bukti pembelian** | Gambar bukti pembelian barang oleh pelaksana order (Admin Jastiper atau Re-Jastiper). |

### 1.2 13 Keputusan Bos yang Terkunci

| # | Keputusan | Ringkasan di PRD |
|---|---|---|
| 1 | Domain MVP | Subdomain platform per tenant (`<slug>.<PLATFORM_BASE_DOMAIN>`). Tabel `domains` disiapkan untuk custom domain nanti. |
| 2 | Katalog menu | Katalog global diinput Super Admin. Admin Jastiper bisa menambah menu custom milik tenant. |
| 3 | Verifikasi pembayaran MVP | QRIS statis plus verifikasi manual Admin Jastiper. QRIS dinamis dan callback otomatis ditunda. |
| 4 | QRIS per tenant | Satu QRIS aktif per tenant di MVP. Boleh diganti dengan riwayat tersimpan. Skema siap multi-QRIS. |
| 5 | Assign order | Assign manual oleh Admin Jastiper dan pool klaim oleh Re-Jastiper. Diatur per tenant. |
| 6 | Cakupan Re-Jastiper | Satu akun bisa tergabung di beberapa tenant. Pilih tenant aktif setelah login. Isolasi data per tenant aktif. |
| 7 | Receipt | Sistem generate receipt otomatis setelah Admin Jastiper memverifikasi pembayaran. Output gambar (PNG), bukan PDF, dirender server-side dari komponen/template receipt yang sudah ada di repo. Detail package render dipilih saat implementasi. |
| 8 | Nomor resi | Satu nomor resi per order, dibuat otomatis saat pembayaran diverifikasi. Dipakai untuk tracking customer dan referensi unggah bukti pembelian. |
| 9 | Customer | Guest checkout plus opsi buat akun. Tracking lewat link unik dan nomor resi dengan verifikasi nomor HP/WhatsApp. Detail teknis diverifikasi saat desain. |
| 10 | `settlement_accounts` | Disiapkan di skema MVP sebagai fondasi integrasi PJSP. Fitur generate QRIS belum ada di MVP. |
| 11 | Fee jastip | Flat Rupiah per unit quantity. Satu nilai per tenant di MVP. Tampilan selalu memisahkan harga menu asli dan fee jastip. |
| 12 | Relasi toko-menu-tenant | Satu tenant boleh menjual menu dari banyak toko (katalog global). Harga ikut katalog, margin lewat fee jastip per item. Menu custom boleh berdiri sendiri atau terkait toko. |
| 13 | Gagal/Kadaluarsa | Tidak ada batas waktu otomatis. Admin Jastiper menandai Gagal/Kadaluarsa secara manual. |

---

## 2. Aktor dan Model Akses

| Aktor | Cara masuk | Scope data |
|---|---|---|
| Guest | Tanpa login, di storefront tenant | Hanya storefront tenant yang diakses dan order miliknya lewat token order |
| Customer | Akun customer opsional per tenant, atau guest checkout | Order miliknya di tenant tersebut |
| Re-Jastiper | Akun staff dengan membership `RE_JASTIPER` di satu atau beberapa tenant | Hanya tenant aktif; pool dan order yang di-assign/diklaim di tenant aktif |
| Admin Jastiper | Akun staff dengan membership `ADMIN_JASTIPER` di satu tenant | Hanya tenant miliknya |
| Super Admin | Akun staff dengan `platform_role = SUPER_ADMIN` | Platform, semua tenant (monitoring read-only) |
| Sistem | Proses internal backend | Pembuatan order, receipt, resi, timeline, dan aturan transaksi |

Aturan model akun:

- Akun staff disimpan di `users`. Peran tenant disimpan di `tenant_memberships`.
- Satu tenant punya tepat satu Admin Jastiper aktif di MVP. Skema siap untuk multi-admin
  dengan melonggarkan constraint nanti.
- Satu Re-Jastiper bisa punya membership aktif di beberapa tenant. Setelah login,
  Re-Jastiper memilih tenant aktif. Token akses menyimpan `activeTenantId` dan role
  membership. Semua query memakai tenant aktif tersebut.
- Akun customer bersifat per tenant. Customer tenant A tidak bisa login ke storefront tenant B. Guest checkout tidak membuat akun customer.
- Super Admin tidak punya membership tenant dan tidak bisa menjalankan aksi operasional
  tenant (verifikasi pembayaran, ubah status order, kelola QRIS).
- Super Admin mengelola seluruh akun staff dan membership. Admin Jastiper boleh
  mengundang/mendaftarkan Re-Jastiper ke tenantnya sendiri (membuat akun Re-Jastiper
  baru atau menambahkan akun yang sudah ada), tetapi tidak boleh mengelola membership
  Admin Jastiper atau tenant lain.

---

## 3. User Stories per Role

Prioritas: **Wajib MVP** atau **Lanjutan**. Setiap cerita menyebut aktor dan hasil
yang bisa diamati.

### 3.1 Customer

| ID | User story | Prioritas |
|---|---|---|
| C-01 | Sebagai customer, saya buka domain tenant dan melihat brand, logo, deskripsi, serta katalog menu tenant. | Wajib MVP |
| C-02 | Sebagai customer, saya melihat menu dari beberapa Toko dan menu custom tenant dalam satu storefront. | Wajib MVP |
| C-03 | Sebagai customer, saya melihat harga asli menu dan fee jastip per item secara terpisah sebelum checkout. | Wajib MVP |
| C-04 | Sebagai customer, saya mengatur jumlah item di keranjang dan melihat subtotal, total fee jastip, dan grand total. | Wajib MVP |
| C-05 | Sebagai customer tanpa akun, saya checkout sebagai guest dengan nama, nomor HP/WhatsApp, dan catatan. | Wajib MVP |
| C-06 | Sebagai customer, saya bisa membuat akun tenant dan login untuk melihat riwayat order saya. | Wajib MVP |
| C-07 | Sebagai customer, setelah checkout saya melihat nomor order, total tagihan, QRIS statis tenant, dan instruksi pembayaran. | Wajib MVP |
| C-08 | Sebagai customer, saya mengunggah bukti bayar dan mengisi nama pengirim sebelum Admin Jastiper memverifikasi. | Wajib MVP |
| C-09 | Sebagai customer, saya melihat status order, alasan penolakan bukti bayar, dan bisa mengunggah ulang bukti bayar. | Wajib MVP |
| C-10 | Sebagai customer, setelah pembayaran diverifikasi saya melihat receipt gambar dan nomor resi saya. | Wajib MVP |
| C-11 | Sebagai customer, saya melacak order lewat link unik, atau lewat nomor resi dan verifikasi nomor HP/WhatsApp. | Wajib MVP |
| C-12 | Sebagai customer, saya melihat timeline status order dan bukti pembelian yang diunggah pelaksana. | Wajib MVP |
| C-13 | Sebagai customer, saya melihat alasan bila order ditandai Gagal/Kadaluarsa. | Wajib MVP |
| C-14 | Sebagai customer, saya menerima notifikasi WhatsApp atau email untuk perubahan status. | Lanjutan |

### 3.2 Admin Jastiper

| ID | User story | Prioritas |
|---|---|---|
| AJ-01 | Sebagai Admin Jastiper, saya login ke dashboard tenant dan hanya melihat data tenant saya. | Wajib MVP |
| AJ-02 | Sebagai Admin Jastiper, saya mengatur nama brand, logo, warna, deskripsi, dan kontak WhatsApp storefront. | Wajib MVP |
| AJ-03 | Sebagai Admin Jastiper, saya mengatur fee jastip flat Rupiah per unit untuk tenant saya. | Wajib MVP |
| AJ-04 | Sebagai Admin Jastiper, saya memilih menu global dari katalog Super Admin untuk dijual di etalase tenant saya. | Wajib MVP |
| AJ-05 | Sebagai Admin Jastiper, saya menambah, mengubah, dan menonaktifkan menu custom milik tenant. Menu custom boleh terkait Toko atau berdiri sendiri. | Wajib MVP |
| AJ-06 | Sebagai Admin Jastiper, saya mengunggah QRIS statis aktif dan menggantinya. QRIS lama tetap tersimpan sebagai riwayat. | Wajib MVP |
| AJ-07 | Sebagai Admin Jastiper, saya melihat akses daftar order tenant dengan filter status, tanggal, dan pencarian. | Wajib MVP |
| AJ-08 | Sebagai Admin Jastiper, saya memverifikasi atau menolak bukti bayar customer secara manual. | Wajib MVP |
| AJ-09 | Sebagai Admin Jastiper, setelah pembayaran diverifikasi sistem membuat receipt gambar dan nomor resi otomatis untuk order. | Wajib MVP |
| AJ-10 | Sebagai Admin Jastiper, saya menandai order siap diproses setelah pembayaran diverifikasi. | Wajib MVP |
| AJ-11 | Sebagai Admin Jastiper, saya meng-assign order ke Re-Jastiper di tenant saya atau memproses order sendiri. | Wajib MVP |
| AJ-12 | Sebagai Admin Jastiper yang memproses sendiri, saya menandai order Diproses dan mengunggah bukti pembelian. | Wajib MVP |
| AJ-13 | Sebagai Admin Jastiper, saya menandai order Selesai setelah bukti pembelian diunggah. | Wajib MVP |
| AJ-14 | Sebagai Admin Jastiper, saya menandai order Gagal/Kadaluarsa secara manual dengan alasan. | Wajib MVP |
| AJ-15 | Sebagai Admin Jastiper, saya melihat, menambah/mengundang, dan menonaktifkan Re-Jastiper di tenant saya. | Wajib MVP |
| AJ-16 | Sebagai Admin Jastiper, saya mengatur apakah tenant mengizinkan assign manual dan pool klaim. | Wajib MVP |
| AJ-17 | Sebagai Admin Jastiper, saya melihat laporan ringkas order per status dan performa Re-Jastiper di tenant saya. | Wajib MVP |
| AJ-18 | Sebagai Admin Jastiper, saya mendaftarkan akun Re-Jastiper baru atau menambahkan akun Re-Jastiper yang sudah ada ke tenant saya. | Wajib MVP |
| AJ-19 | Sebagai Admin Jastiper, saya memiliki lebih dari satu admin di tenant yang sama. | Lanjutan |
| AJ-20 | Sebagai Admin Jastiper, saya mengatur pembatasan akses per Re-Jastiper. | Lanjutan |

### 3.3 Re-Jastiper

| ID | User story | Prioritas |
|---|---|---|
| RJ-01 | Sebagai Re-Jastiper, saya login dan melihat daftar tenant tempat saya terdaftar. | Wajib MVP |
| RJ-02 | Sebagai Re-Jastiper dengan beberapa tenant, saya memilih tenant aktif setelah login dan bisa berpindah tenant aktif. | Wajib MVP |
| RJ-03 | Sebagai Re-Jastiper, saya melihat ringkasan order di tenant aktif: pool tersedia, order saya, dan riwayat. | Wajib MVP |
| RJ-04 | Sebagai Re-Jastiper, saya melihat pool order tenant aktif saat pool klaim diaktifkan Admin Jastiper. | Wajib MVP |
| RJ-05 | Sebagai Re-Jastiper, saya mengklaim satu order dari pool. Klaim bersifat atomik dan satu order hanya bisa diklaim satu Re-Jastiper. | Wajib MVP |
| RJ-06 | Sebagai Re-Jastiper, saya melihat daftar order yang di-assign manual atau saya klaim di tenant aktif. | Wajib MVP |
| RJ-07 | Sebagai Re-Jastiper, saya menandai order mulai Diproses. | Wajib MVP |
| RJ-08 | Sebagai Re-Jastiper, saya mengunggah bukti pembelian untuk order yang sedang saya kerjakan. | Wajib MVP |
| RJ-09 | Sebagai Re-Jastiper, saya hanya bisa melihat data order tenant aktif yang di-assign atau saya klaim. | Wajib MVP |
| RJ-10 | Sebagai Re-Jastiper, saya tidak bisa memverifikasi pembayaran, menandai Selesai, atau menandai Gagal/Kadaluarsa. | Wajib MVP |
| RJ-11 | Sebagai Re-Jastiper, saya melihat rating dan riwayat performa saya. | Lanjutan |

### 3.4 Super Admin

| ID | User story | Prioritas |
|---|---|---|
| SA-01 | Sebagai Super Admin, saya membuat tenant baru dengan nama, slug, dan subdomain platform. | Wajib MVP |
| SA-02 | Sebagai Super Admin, saya mengaktifkan dan menangguhkan tenant. | Wajib MVP |
| SA-03 | Sebagai Super Admin, saya melihat dan mengelola daftar domain tenant. Tabel siap untuk custom domain. | Wajib MVP |
| SA-04 | Sebagai Super Admin, saya membuat, mengubah, dan menonaktifkan data Toko global. | Wajib MVP |
| SA-05 | Sebagai Super Admin, saya membuat, mengubah, menonaktifkan, dan mengelompokkan menu katalog global per Toko. | Wajib MVP |
| SA-06 | Sebagai Super Admin, saya membuat, menonaktifkan, dan mengatur akun staff. | Wajib MVP |
| SA-07 | Sebagai Super Admin, saya menambahkan Admin Jastiper atau Re-Jastiper ke tenant sebagai membership. | Wajib MVP |
| SA-08 | Sebagai Super Admin, saya melihat monitoring order lintas tenant secara read-only. | Wajib MVP |
| SA-09 | Sebagai Super Admin, saya melihat ringkasan tenant, order per status, dan QRIS aktif tenant. | Wajib MVP |
| SA-10 | Sebagai Super Admin, saya tidak bisa mengubah status order, memverifikasi pembayaran, atau mengelola QRIS tenant. | Wajib MVP |
| SA-11 | Sebagai Super Admin, saya mengatur custom domain penuh dengan verifikasi DNS. | Lanjutan |
| SA-12 | Sebagai Super Admin, saya mengelola settlement account PJSP untuk generate QRIS. | Lanjutan |

---

## 4. User Flow Utama

### 4.1 Flow Customer: Domain Tenant sampai Selesai

1. Customer membuka `https://<slug>.<PLATFORM_BASE_DOMAIN>`.
   Backend/storefront me-resolve host ke `domains.hostname` lalu ke tenant aktif.
   Jika tenant tidak ada atau tidak aktif, tampil halaman tidak tersedia.
2. Customer melihat katalog etalase tenant. UI menampilkan harga asli menu
   (`menus.price`) dan fee jastip per unit secara terpisah, tidak digabung menjadi
   satu harga. Fee jastip diambil dari `tenants.jastip_fee_per_item`.
3. Customer menambah item ke keranjang. Customer bisa checkout sebagai guest atau
   login/membuat akun customer tenant.
4. Customer mengisi nama, nomor HP/WhatsApp, dan catatan, lalu submit order.
   Server memvalidasi item milik tenant, menghitung ulang semua harga dan fee,
   dan memastikan tenant punya QRIS aktif. Server membuat order berstatus
   **Menunggu Pembayaran** dan mengembalikan link order unik.
5. Customer melihat total tagihan, QRIS statis tenant, dan instruksi pembayaran.
   Order menyimpan snapshot `qris_account_id` yang ditampilkan saat checkout.
6. Customer membayar lewat QRIS tersebut, lalu mengunggah bukti bayar dan nama
   pengirim. Order tetap **Menunggu Pembayaran** sampai Admin Jastiper memeriksa.
7. Admin Jastiper memverifikasi pembayaran. Status menjadi **Pembayaran Diverifikasi**.
   Dalam transaksi yang sama, sistem membuat receipt gambar (PNG) dan satu nomor
   resi plus link tracking unik.
8. Admin Jastiper menandai order **Siap Diproses**.
9. Pelaksana order (Admin Jastiper sendiri atau Re-Jastiper) mengambil order lalu
   menandai **Diproses**, membeli barang, dan mengunggah bukti pembelian. Status
   menjadi **Bukti Pembelian Diunggah**.
10. Admin Jastiper memeriksa bukti pembelian lalu menandai **Selesai**.
11. Customer memantau status lewat link unik, atau lewat nomor resi dan verifikasi
    nomor HP/WhatsApp. Customer melihat timeline, receipt, resi, dan bukti pembelian.

### 4.2 Flow Verifikasi Pembayaran, Receipt, dan Resi

**Verifikasi berhasil (Admin Jastiper):**

1. Admin membuka detail order berstatus Menunggu Pembayaran dengan bukti bayar
   berstatus `SUBMITTED`.
2. Admin mencocokkan nominal, nama pengirim, dan waktu dengan mutasi QRIS.
3. Admin menekan **Verifikasi Pembayaran**.
4. Backend dalam satu transaksi:
   - menandai payment `VERIFIED` dan mengisi `verified_by`, `verified_at`;
   - mengubah status order menjadi **Pembayaran Diverifikasi**;
   - membuat receipt gambar (PNG) unik beserta payload snapshot;
   - membuat nomor resi unik dan token tracking;
   - menulis riwayat status.
5. Jika pembuatan receipt gambar gagal, transaksi dibatalkan dan status order tetap
   Menunggu Pembayaran. Tidak boleh ada order terverifikasi tanpa receipt dan resi.

**Penolakan bukti bayar:**

1. Admin menekan **Tolak Bukti Bayar** dan menulis alasan.
2. Payment menjadi `REJECTED` dengan alasan. Order tetap **Menunggu Pembayaran**.
3. Customer melihat alasan penolakan dan bisa mengunggah bukti bayar baru.

### 4.3 Flow Admin Jastiper Merangkap Re-Jastiper

1. Admin Jastiper memverifikasi pembayaran lalu menandai order **Siap Diproses**.
2. Admin memilih **Proses Sendiri**.
3. Sistem membuat assignment aktif dengan `assignee = Admin Jastiper` dan
   `source = SELF`, lalu mengubah status order menjadi **Diproses**.
4. Admin mengunggah bukti pembelian. Status menjadi **Bukti Pembelian Diunggah**.
5. Admin memeriksa kembali bukti lalu menandai **Selesai**.
6. Assignment aktif berubah menjadi `COMPLETED`.

### 4.4 Flow Re-Jastiper dengan Assign Manual

1. Super Admin atau Admin Jastiper membuat/menambahkan akun Re-Jastiper dan
   membership `RE_JASTIPER` ke tenant. `allow_manual_assign` tenant harus aktif.
2. Admin Jastiper membuka order berstatus **Siap Diproses** dan memilih
   **Assign ke Re-Jastiper**.
3. Sistem memvalidasi Re-Jastiper adalah member aktif tenant, melepas assignment
   aktif sebelumnya bila ada, dan membuat assignment aktif baru dengan
   `source = MANUAL_ASSIGN`. Order tetap **Siap Diproses** sampai Re-Jastiper mulai.
4. Re-Jastiper login, memilih tenant aktif bila punya beberapa tenant, lalu membuka
   order tersebut.
5. Re-Jastiper menandai order **Diproses**, membeli barang, dan mengunggah bukti
   pembelian. Status menjadi **Bukti Pembelian Diunggah**.
6. Admin Jastiper memeriksa bukti lalu menandai **Selesai**.

### 4.5 Flow Re-Jastiper dengan Pool Klaim

1. Admin Jastiper menandai order **Siap Diproses** tanpa meng-assign siapa pun.
   Tenant harus mengaktifkan `allow_pool_claim`.
2. Order muncul di pool Re-Jastiper tenant tersebut.
3. Re-Jastiper membuka pool, melihat ringkasan order tanpa nama, nomor HP, atau
   alamat customer (hanya item, jumlah, catatan, dan waktu masuk pool), lalu
   menekan **Klaim Order**.
4. Backend menjalankan klaim atomik: status order harus **Siap Diproses**, belum ada
   assignment aktif, pool diaktifkan, dan Re-Jastiper member aktif tenant.
5. Bila berhasil, sistem membuat assignment aktif dengan `source = POOL_CLAIM`.
   Bila order sudah diklaim pihak lain, API mengembalikan `409`.
6. Re-Jastiper melihat data customer setelah klaim, menandai **Diproses**, membeli
   barang, dan mengunggah bukti pembelian.
7. Admin Jastiper menandai **Selesai** setelah memeriksa bukti.

### 4.6 Flow Manual Gagal/Kadaluarsa

1. Tidak ada job otomatis yang membatalkan atau memberi batas waktu order.
2. Admin Jastiper membuka order non-terminal dan memilih **Tandai Gagal/Kadaluarsa**.
3. Admin wajib mengisi alasan. Alasan ini tampil ke customer di tracking.
4. Backend mengubah status order menjadi **Gagal/Kadaluarsa**, melepas assignment
   aktif menjadi `RELEASED`, dan menulis riwayat status.
5. Status terminal tidak bisa diubah lagi di MVP. Refund di luar sistem tidak dicatat
   di MVP; lihat risiko di §11.

### 4.7 Flow Customer Tracking dan Receipt

1. Setelah verifikasi pembayaran, customer mendapat link unik yang memuat token
   tracking, nomor resi, dan receipt.
2. Link unik membuka halaman tracking. Customer wajib memasukkan nomor HP/WhatsApp
   yang cocok dengan nomor order sebelum data tampil.
3. Alternatif tanpa link: customer membuka `/track`, mengisi nomor resi dan nomor HP.
4. Setelah verifikasi cocok, customer melihat status, timeline, receipt, nomor resi,
   dan bukti pembelian.
5. Customer yang login di tenant bisa melihat order miliknya tanpa verifikasi ulang.

### 4.8 Diagram Status Order

```mermaid
stateDiagram-v2
  [*] --> MENUNGGU_PEMBAYARAN: Customer checkout
  MENUNGGU_PEMBAYARAN --> PEMBAYARAN_DIVERIFIKASI: Admin verifikasi bayar (receipt + resi)
  PEMBAYARAN_DIVERIFIKASI --> SIAP_DIPROSES: Admin tandai siap
  SIAP_DIPROSES --> DIPROSES: Admin proses sendiri atau pelaksana mulai
  DIPROSES --> BUKTI_PEMBELIAN_DIUNGGAH: Pelaksana unggah bukti
  BUKTI_PEMBELIAN_DIUNGGAH --> SELESAI: Admin selesaikan
  MENUNGGU_PEMBAYARAN --> GAGAL_KADALUARSA: Admin tandai manual
  PEMBAYARAN_DIVERIFIKASI --> GAGAL_KADALUARSA: Admin tandai manual
  SIAP_DIPROSES --> GAGAL_KADALUARSA: Admin tandai manual
  DIPROSES --> GAGAL_KADALUARSA: Admin tandai manual
  BUKTI_PEMBELIAN_DIUNGGAH --> GAGAL_KADALUARSA: Admin tandai manual
```

---

## 5. Status Order dan Transisi

Kode status kanonik disimpan sebagai string. Label UI memakai Bahasa Indonesia.

| Kode | Label UI | Arti |
|---|---|---|
| `WAITING_PAYMENT` | Menunggu Pembayaran | Order dibuat, customer belum divalidasi pembayarannya |
| `PAYMENT_VERIFIED` | Pembayaran Diverifikasi | Pembayaran lolos verifikasi manual, receipt dan resi sudah terbit |
| `READY_TO_PROCESS` | Siap Diproses | Order siap di-assign, diklaim, atau diproses Admin |
| `IN_PROCESS` | Diproses | Pelaksana sudah mulai membeli pesanan |
| `PURCHASE_PROOF_UPLOADED` | Bukti Pembelian Diunggah | Pelaksana sudah mengunggah bukti pembelian |
| `COMPLETED` | Selesai | Order selesai dan dikonfirmasi Admin Jastiper |
| `FAILED_EXPIRED` | Gagal/Kadaluarsa | Order ditandai gagal secara manual oleh Admin Jastiper |

### 5.1 Matriks Transisi dan Pelaku

| Dari | Ke | Pemicu | Pelaku yang boleh | Aturan |
|---|---|---|---|---|
| — | `WAITING_PAYMENT` | Checkout | Customer, guest, atau sistem | Tenant aktif, QRIS aktif, item valid milik etalase tenant |
| `WAITING_PAYMENT` | `PAYMENT_VERIFIED` | Verifikasi pembayaran | Admin Jastiper tenant | Hanya payment berstatus `SUBMITTED`; receipt dan resi dibuat dalam transaksi yang sama |
| `WAITING_PAYMENT` | `WAITING_PAYMENT` | Tolak bukti bayar | Admin Jastiper tenant | Payment menjadi `REJECTED`; customer boleh unggah bukti baru |
| `WAITING_PAYMENT` | `FAILED_EXPIRED` | Tandai gagal | Admin Jastiper tenant | Alasan wajib |
| `PAYMENT_VERIFIED` | `READY_TO_PROCESS` | Tandai siap diproses | Admin Jastiper tenant | Receipt dan resi sudah ada |
| `PAYMENT_VERIFIED` | `FAILED_EXPIRED` | Tandai gagal | Admin Jastiper tenant | Alasan wajib; refund di luar sistem |
| `READY_TO_PROCESS` | `IN_PROCESS` | Proses sendiri atau mulai | Admin Jastiper (assignment `SELF`) atau Re-Jastiper yang di-assign/klaim | Re-Jastiper harus assignee aktif; Admin membuat assignment `SELF` saat mulai |
| `READY_TO_PROCESS` | `READY_TO_PROCESS` | Assign/reassign manual | Admin Jastiper tenant | `allow_manual_assign` aktif; assignment lama `RELEASED` |
| `READY_TO_PROCESS` | `READY_TO_PROCESS` | Klaim pool | Re-Jastiper member aktif tenant | `allow_pool_claim` aktif; belum ada assignment aktif; atomik |
| `READY_TO_PROCESS` | `FAILED_EXPIRED` | Tandai gagal | Admin Jastiper tenant | Alasan wajib; assignment aktif dilepas |
| `IN_PROCESS` | `PURCHASE_PROOF_UPLOADED` | Unggah bukti pembelian | Pelaksana = assignee aktif | Hanya assignee; file valid |
| `IN_PROCESS` | `FAILED_EXPIRED` | Tandai gagal | Admin Jastiper tenant | Alasan wajib; assignment aktif dilepas |
| `PURCHASE_PROOF_UPLOADED` | `COMPLETED` | Selesaikan order | Admin Jastiper tenant | Minimal satu bukti pembelian tersimpan |
| `PURCHASE_PROOF_UPLOADED` | `FAILED_EXPIRED` | Tandai gagal | Admin Jastiper tenant | Alasan wajib; assignment aktif dilepas |
| `COMPLETED` | — | Terminal | Tidak ada | Tidak ada perubahan status di MVP |
| `FAILED_EXPIRED` | — | Terminal | Tidak ada | Tidak ada perubahan status di MVP |

Aturan tambahan:

- Tidak ada transisi otomatis ke Gagal/Kadaluarsa. Tidak ada penjadwal timeout.
- Super Admin tidak boleh mengubah status order tenant.
- Setiap transisi menulis `order_status_history`.
- Assign dan klaim hanya terjadi saat order `READY_TO_PROCESS`. Reassign hanya saat
  `READY_TO_PROCESS`.
- Saat order `COMPLETED`, assignment aktif menjadi `COMPLETED`. Saat order
  `FAILED_EXPIRED` atau reassign, assignment aktif menjadi `RELEASED`.
- Payment attempt `SUBMITTED` menjadi `VERIFIED` atau `REJECTED`. Satu order hanya
  boleh punya satu payment `SUBMITTED` dan satu payment `VERIFIED`.

---

## 6. MVP vs Fitur Lanjutan

### 6.1 MVP (Wajib)

- Tenant dan subdomain platform: `<slug>.<PLATFORM_BASE_DOMAIN>`, satu domain utama
  per tenant. Tabel `domains` siap untuk custom domain.
- Super Admin: CRUD tenant, aktivasi/suspend, CRUD Toko global, CRUD menu global,
  manajemen akun staff, seluruh membership tenant, monitoring read-only.
- Admin Jastiper: login, pengaturan brand/storefront, fee jastip flat Rupiah per unit
  di level tenant, pengelolaan etalase (`tenant_menus`), menu custom, QRIS statis
  aktif dengan riwayat, verifikasi/tolak pembayaran, receipt gambar dan resi
  otomatis, status order, assign manual/self, kelola bukti pembelian, tandai selesai
  atau gagal manual, mengundang/mendaftarkan Re-Jastiper ke tenant sendiri, dan
  melihat laporan ringkas order per status serta performa Re-Jastiper di
  `/admin/reports`.
- Re-Jastiper: akun multi-tenant, pilih/pindah tenant aktif, pool klaim jika aktif,
  order assign manual, mulai proses, unggah bukti pembelian.
- Storefront customer mobile-first: katalog, keranjang, guest checkout, akun
  customer opsional, pembayaran QRIS statis, unggah bukti bayar, tracking lewat
  link unik atau nomor resi dan verifikasi nomor HP, receipt gambar dan status
  timeline.
- Harga asli menu dan fee jastip tampil terpisah di storefront, keranjang, checkout,
  detail order, receipt, dan tracking. Jangan digabung menjadi satu harga.
- Fee jastip flat Rupiah per unit quantity dihitung server-side. Harga dan fee
  di-snapshot ke `order_items`.
- Transaksi atomik untuk verifikasi pembayaran, receipt gambar, resi, klaim pool,
  dan assignment aktif.
- Laporan Admin Jastiper di `/admin/reports`: ringkasan order per status dan per
  Re-Jastiper untuk rentang tanggal, tanpa data pribadi customer. Scope mengikuti
  D-09; bukan laporan per menu atau ekspor.
- Sistem desain NOTA (disetujui Bos): storefront memakai `data-surface="storefront"`,
  backoffice memakai `data-surface="backoffice"`, warna brand tenant diolah
  `resolveTenantBrand()` agar kontras AA, font Plus Jakarta Sans dan JetBrains
  Mono dimuat lewat `next/font/google`, dan receipt PNG memakai kanvas acuan 720px
  dengan template terang.
- Tema terang dan gelap (dark mode) wajib di storefront dan backoffice. Token
  permukaan gelap terpisah, mengikuti `prefers-color-scheme`, dapat diubah manual,
  tersimpan, tanpa flash saat load, dan semua pasangan teks/kontrol memenuhi WCAG
  AA. Detail ada di §8.5.
- Asumsi desain D-02 dan D-04 sampai D-09 disetujui Bos: storefront header ringkas
  dan sticky cart bar tanpa bottom tab, custom domain di Super Admin read-only
  dengan label "Belum tersedia di MVP", pool Re-Jastiper hanya ringkasan item dan
  catatan tanpa data pribadi customer, dan laporan mengikuti D-09.
- Keputusan 13: Gagal/Kadaluarsa hanya manual oleh Admin Jastiper.
- Skema siap untuk multi-QRIS, custom domain, multi-admin, `settlement_accounts`.
- Keamanan dasar: password bcrypt, JWT access 15 menit dan refresh 7 hari, isolasi
  tenant, validasi zod, error contract, file upload divalidasi tipe dan ukuran,
  `password_hash` tidak pernah dikirim di response.

### 6.2 Fitur Lanjutan (Nice-to-Have)

| Fitur | Catatan |
|---|---|
| Generate QRIS via PJSP | Memakai `settlement_accounts`; belum di MVP |
| Multi-QRIS aktif | Skema `qris_accounts` sudah siap; UI pemilihan belum |
| QRIS dinamis dan callback otomatis | Verifikasi pembayaran otomatis; ditunda |
| Rekonsiliasi pembayaran otomatis | Cocokkan mutasi/callback dengan order |
| Notifikasi WhatsApp atau email | Status order, link tracking, OTP WA |
| Rating dan review Re-Jastiper | Butuh data order selesai per pelaksana |
| Laporan lanjutan | Tren, breakdown per menu/Toko, ekspor; MVP hanya ringkasan order per status dan per Re-Jastiper (D-09) |
| Multi-admin per tenant | Tinggal melonggarkan constraint unik admin aktif |
| Dispute dan refund | Alur sengketa, refund, status refund |
| Custom domain penuh | Verifikasi DNS, SSL, self-service domain tenant |
| Import CSV/Excel | Katalog menu atau data lain |
| Akun customer global lintas tenant | Tidak dianjurkan untuk white-label; perlu keputusan produk |
| Payout/settlement ke Re-Jastiper | Butuh data komisi dan akun pembayaran pelaksana |
| Auto-expiry/pembatalan otomatis | Bertentangan dengan keputusan 13 di MVP |

---

## 7. Struktur Data dan Isolasi Tenant

Detail lengkap ada di `docs/DATA_MODEL.md`. Ringkasan tabel:

| Area | Tabel | Pemilik data |
|---|---|---|
| Platform | `tenants`, `domains` | Super Admin |
| Akun | `users`, `tenant_memberships` | Super Admin; membership menghubungkan user dan tenant |
| Katalog global | `stores`, `menus` (`scope = GLOBAL`) | Super Admin |
| Katalog tenant | `menus` (`scope = TENANT_CUSTOM`), `tenant_menus` | Admin Jastiper tenant |
| Customer | `customers` | Customer tenant; dibaca Admin tenant |
| Transaksi | `orders`, `order_items`, `payments`, `receipts`, `resi_tracking`, `order_status_history` | Tenant |
| Fulfillment | `assignments`, `proof_of_purchase` | Tenant |
| Pembayaran tenant | `qris_accounts`, `settlement_accounts` | Admin Jastiper (settlement disiapkan untuk PJSP) |

Aturan isolasi tenant:

1. Semua tabel milik tenant punya kolom `tenant_id`. Query wajib memfilter `tenant_id`.
2. Tenant staff berasal dari JWT `activeTenantId` yang sudah divalidasi membership.
   Server mengabaikan `tenantId` dari body atau query untuk role tenant.
3. Storefront publik me-resolve tenant dari host/domain. Customer token dan tracking
   token harus cocok dengan tenant hasil resolusi.
4. Akses lintas tenant oleh staff atau customer mengembalikan `404`, bukan `403`,
   supaya keberadaan data tidak bocor.
5. Re-Jastiper hanya melihat data tenant aktif. Pindah tenant menerbitkan token baru.
6. Super Admin bisa membaca data lintas tenant untuk monitoring, tetapi tidak bisa
   mengubah data operasional tenant.
7. Order menyimpan snapshot nama, Harga menu, fee, Toko, dan kontak customer. Perubahan
   katalog atau harga tidak mengubah order lama.
8. Unique constraint penting: `domains.hostname`, `users.email`,
   `tenant_memberships (tenant_id, user_id)`, `tenant_menus (tenant_id, menu_id)`,
   `orders (tenant_id, order_number)`, `resi_tracking.resi_number`,
   `receipts.receipt_number`, `assignments` aktif per order, `qris_accounts` aktif
   per tenant.

---

## 8. Rancangan Halaman Utama

Detail route, elemen, aksi, dan state ada di `docs/PAGES.md`. Ringkasan:

### 8.1 Storefront Customer (mobile-first)

- Host: `<slug>.<PLATFORM_BASE_DOMAIN>`.
- Halaman: `/` katalog tenant, `/cart`, `/checkout`, `/order/[accessToken]`,
  `/track`, `/track/[trackingToken]`, `/account/login`, `/account/register`,
  `/account/orders`.
- Fokus mobile: kartu menu, sticky cart, tombol besar minimal 48px, status order
  jelas, QRIS mudah diunduh/dipindai, unggah bukti bayar dari kamera/galeri.
- Tanpa daftar jastiper, tanpa pemilihan jastiper, tanpa tautan lintas tenant.
- Navigasi storefront mengikuti D-02: header ringkas berisi tautan Lacak dan Akun,
  plus bar keranjang sticky saat ada item. Tidak ada bottom tab bar di storefront.
- Tema terang dan gelap berlaku di semua halaman storefront (§8.5).

### 8.2 Dashboard Admin Jastiper

- Host backoffice: `admin.<PLATFORM_BASE_DOMAIN>` (path `/admin/*`).
- Halaman: `/admin/dashboard`, `/admin/orders`, `/admin/orders/[id]`,
  `/admin/menus`, `/admin/rejastipers`, `/admin/qris`, `/admin/reports`,
  `/admin/settings`.
- Aksi utama: verifikasi/tolak pembayaran, tandai siap, assign/self assign, tandai
  selesai, tandai gagal, kelola etalase dan fee, kelola QRIS, lihat laporan order
  per status dan performa Re-Jastiper.
- Nomor resi dan receipt tampil di detail order setelah verifikasi.

### 8.3 Dashboard Re-Jastiper

- Path `/rejastiper/*` di backoffice yang sama.
- Halaman: `/rejastiper/dashboard`, `/rejastiper/pool`, `/rejastiper/orders`,
  `/rejastiper/orders/[id]`, dan `/select-tenant` untuk pilih/pindah tenant.
- Pool hanya menampilkan ringkasan item, jumlah, catatan order, dan waktu masuk
  pool. Nama, nomor HP, dan alamat customer disembunyikan sebelum klaim (D-08).
  Setelah klaim, data customer tampil.

### 8.4 Dashboard Super Admin

- Path `/super-admin/*` di backoffice yang sama.
- Halaman: `/super-admin/dashboard`, `/super-admin/tenants`,
  `/super-admin/tenants/[id]`, `/super-admin/domains`, `/super-admin/stores`,
  `/super-admin/catalog`, `/super-admin/users`, `/super-admin/monitoring`.
- Monitoring bersifat read-only. Tidak ada aksi verifikasi bayar atau status order.

### 8.5 Sistem Desain NOTA, Tema, dan Keputusan Desain

Sistem desain yang disetujui Bos adalah **NOTA** (motif struk belanja: garis
putus-putus, kode monospaced, pemisahan tegas harga menu dan fee jastip). Mockup
dan token dikelola designer; PRD ini menetapkan requirement produknya.

Permukaan:

- Storefront customer: `data-surface="storefront"`, latar hangat, aksen warna
  brand tenant.
- Backoffice Admin Jastiper, Re-Jastiper, dan Super Admin:
  `data-surface="backoffice"`, latar sejuk, aksen utama hijau Daun. Warna brand
  tenant tidak dipakai untuk permukaan operasional.
- Storefront tidak pernah menampilkan tautan lintas tenant atau daftar jastiper.
- Label status order selalu teks + ikon; warna hanya penegas.

Keputusan desain yang disetujui:

- **D-02**: storefront memakai header ringkas + sticky cart bar tanpa bottom tab
  bar. Backoffice memakai sidebar desktop, bottom nav 4 destinasi + sheet
  "Lainnya" di mobile.
- **D-04**: `primary_color` tenant tetap disimpan mentah; tampilan memakai hasil
  `resolveTenantBrand()` yang menggelapkan warna sampai teks putih mencapai
  kontras minimal 4.5:1. Token brand yang diturunkan: `--tenant-brand-solid`,
  `--tenant-brand-hover`, `--tenant-brand-soft`, `--tenant-brand-ink`.
- **D-05**: font Plus Jakarta Sans (sans) dan JetBrains Mono (kode/nomor) dimuat
  lewat `next/font/google`; fallback system-ui dan monospace.
- **D-06**: receipt PNG memakai kanvas acuan 720px, tata letak struk, harga menu
  dan fee jastip terpisah. Template receipt tetap terang di kedua tema.
- **D-07**: custom domain di halaman Super Admin bersifat read-only dan diberi
  label "Belum tersedia di MVP".
- **D-08**: pool Re-Jastiper hanya menampilkan ringkasan item, jumlah, catatan,
  dan waktu masuk pool; tanpa nama, nomor HP, atau alamat customer sebelum klaim.
- **D-09**: laporan performa Admin Jastiper di MVP hanya ringkasan order per
  status dan per Re-Jastiper. Breakdown per menu/Toko, tren, dan ekspor masuk
  lanjutan.

Tema terang dan gelap (D-03 wajib MVP):

1. Semua halaman storefront dan backoffice wajib mendukung tema terang dan
   gelap. Receipt PNG dan preview receipt tetap satu template terang.
2. Tema awal mengikuti `prefers-color-scheme` bila pengguna belum memilih. Toggle
   tema tersedia di header/akun storefront dan topbar backoffice. Pilihan manual
   disimpan di browser (`localStorage`) dan diterapkan sebelum paint agar tidak
   ada flash tema.
3. Atribut `<html data-theme="light|dark">` dan `color-scheme` wajib disetel.
   Token dark adalah lapisan terpisah; jangan membalik warna light atau
   mengandalkan `filter: invert`.
4. Nama token semantik wajib sama di light dan dark: `--surface-bg`,
   `--surface-card`, `--surface-subtle`, `--surface-border`,
   `--surface-border-control`, `--text-primary`, `--text-secondary`,
   `--text-muted`, `--text-placeholder`, `--accent`, `--accent-hover`,
   `--accent-contrast`, `--accent-soft`, `--accent-ink`, `--focus-ring`,
   `--nav-bg`, `--nav-border`, status order `--status-*`, dan token sidebar bila
   ada. Nilai dark ditetapkan designer di `tokens.css`/`tokens.ts`.
5. Kontras wajib: teks minimal 4.5:1 (teks besar minimal 3:1), border kontrol
   minimal 3:1, focus ring terlihat minimal 3:1 terhadap latar di kedua tema.
   Warna status tidak boleh menjadi satu-satunya penanda.
6. Warna brand tenant di tema gelap wajib punya turunan brand yang lolos AA
   terhadap permukaan gelap; kontras teks brand dihitung, bukan diasumsikan.
7. Gambar menu, QRIS, dan bukti pembayaran tidak dikenai filter warna tema.
   Pilihan tema tidak mengubah data order atau receipt.

---

## 9. Rancangan API Utama

Detail endpoint ada di `docs/API.md`. Prinsip utama:

- Backend Express tetap memakai basis `/api`. Autentikasi memakai JWT access 15 menit
  dan refresh 7 hari. Role dicek per aksi, bukan hanya `*:read`.
- **Resolusi tenant untuk staff**: dari `activeTenantId` di JWT. Server memvalidasi
  membership aktif. Client tidak boleh menentukan `tenant_id` untuk route tenant.
- **Resolusi tenant untuk storefront**: middleware membaca host/domain dari header
  `Host`/`X-Forwarded-Host` dan mencari `domains.hostname` dengan status aktif.
  Untuk panggilan browser ke API, storefront dapat mengirim `X-Tenant-Host` yang
  hanya diterima di route publik `/api/storefront/*`. Header ini tidak diterima di
  route staff.
- **Resolusi tenant untuk Super Admin**: route `/api/super-admin/*` memakai scope
  platform dan tidak memakai header tenant.
- Endpoint utama:
  - Auth: login, pilih tenant aktif, refresh, logout, me.
  - Storefront: konteks tenant, katalog, buat order, lihat order, unggah bukti bayar,
    tracking verify, tracking detail, receipt.
  - Admin Jastiper: tenant/setting, QRIS, katalog etalase, menu custom, order list,
    detail, verifikasi/tolak bayar, siap, assign, mulai, unggah bukti pembelian,
    selesai, gagal, laporan ringkas order per status dan per Re-Jastiper.
  - Re-Jastiper: ringkasan, pool, klaim, order saya, detail, mulai, unggah bukti.
  - Super Admin: tenant, domain, Toko, menu global, user, membership, monitoring.
- Error contract: `400` validasi, `401` belum login, `403` tidak punya izin,
  `404` data tidak ada atau milik tenant lain, `409` konflik status/klaim/duplikat.
  Handler async tidak boleh membiarkan error lolos dan mematikan proses.

---

## 10. Permission Matrix per Role

Legenda: ✓ = boleh, — = tidak boleh. Semua izin tenant dibatasi `tenant_id` aktif.
Untuk Re-Jastiper, semua baris hanya berlaku di tenant aktif.

| Kemampuan | Guest | Customer (akun) | Re-Jastiper | Admin Jastiper | Super Admin |
|---|---|---|---|---|---|
| Lihat katalog dan brand tenant | ✓ | ✓ | ✓ (tenant aktif) | ✓ (tenant sendiri) | — |
| Checkout guest | ✓ | — | — | — | — |
| Checkout dengan akun | — | ✓ | — | — | — |
| Lihat order sendiri lewat token/resi | ✓ (miliknya) | ✓ (miliknya) | — | — | — |
| Lihat riwayat order sendiri | — | ✓ | — | — | — |
| Unggah bukti bayar | ✓ (order miliknya) | ✓ (order miliknya) | — | — | — |
| Verifikasi/tolak pembayaran | — | — | — | ✓ | — |
| Terima receipt dan resi otomatis | ✓ (order miliknya) | ✓ | ✓ (order terkait) | ✓ (tenant) | — |
| Tandai `READY_TO_PROCESS` | — | — | — | ✓ | — |
| Assign manual ke Re-Jastiper | — | — | — | ✓ (jika diizinkan tenant) | — |
| Klaim order dari pool | — | — | ✓ (jika diizinkan tenant) | — | — |
| Lihat pool order | — | — | ✓ | — | — |
| Lihat order tenant | — | — | Hanya assignment/klaim sendiri | ✓ semua order tenant | ✓ read-only monitoring |
| Mulai order (`IN_PROCESS`) | — | — | ✓ jika assignee | ✓ jika assignment `SELF` | — |
| Unggah bukti pembelian | — | — | ✓ jika assignee | ✓ jika assignment `SELF` | — |
| Tandai `COMPLETED` | — | — | — | ✓ | — |
| Tandai `FAILED_EXPIRED` | — | — | — | ✓ | — |
| Kelola QRIS tenant | — | — | — | ✓ | — |
| Kelola etalase dan fee tenant | — | — | — | ✓ | — |
| Kelola menu custom tenant | — | — | — | ✓ | — |
| Kelola katalog Toko dan menu global | — | — | — | — | ✓ |
| CRUD tenant dan domain | — | — | — | — | ✓ |
| Kelola akun staff platform dan membership Admin Jastiper | — | — | — | — | ✓ |
| Kelola membership Re-Jastiper di tenant | — | — | — | ✓ (tenant sendiri) | ✓ |
| Lihat daftar Re-Jastiper tenant | — | — | — | ✓ | ✓ |
| Lihat laporan order per status dan performa Re-Jastiper | — | — | — | ✓ (tenant sendiri) | — |
| Monitoring lintas tenant | — | — | — | — | ✓ (read-only) |
| Ubah status order tenant lain | — | — | — | — | — |

Aturan tambahan:

- Re-Jastiper tidak bisa mengakses route `/api/admin/*`.
- Admin Jastiper tidak bisa mengakses `/api/super-admin/*`.
- Super Admin tidak bisa mengakses aksi tulis `/api/admin/*` dan `/api/rejastiper/*`.
- Setiap route mutasi memeriksa permission spesifik (`order:verify_payment`,
  `order:assign`, `qris:update`, dan seterusnya). Permission baca tidak cukup.
- Akses data tenant lain mengembalikan `404`.

---

## 11. Risiko dan Asumsi

Tanda **[DIPUTUSKAN BOS]** berarti keputusan final dari Bos. Tanda **[ASUMSI]**
berarti default MVP yang dipakai sampai ada koreksi. Tanda **[RISIKO]** berarti
perlu mitigasi teknis atau operasional.

| ID | Jenis | Isi | Rekomendasi / Mitigasi |
|---|---|---|---|
| A-01 | DIPUTUSKAN BOS | Fee jastip flat Rupiah per unit quantity, satu nilai per tenant (`tenants.jastip_fee_per_item`). Tidak ada override per menu di MVP. | Tampilan wajib memisahkan harga asli menu dan fee jastip. Fee dihitung server-side dan di-snapshot ke `order_items`. Contoh: menu 20.000 x2, fee 5.000 per unit menghasilkan subtotal menu 40.000, fee jastip 10.000, total 50.000. Angka harga dan fee ditampilkan sebagai dua baris terpisah. |
| A-02 | DIPUTUSKAN BOS | Verifikasi nomor HP/WhatsApp untuk tracking. | Customer membuka link unik atau memasukkan nomor resi, lalu memasukkan nomor HP/WA. Sistem mencocokkan nomor yang dinormalisasi ke format `+62` dengan `orders.customer_phone` tanpa OTP. Wajib rate limit percobaan. OTP WhatsApp masuk fitur lanjutan. |
| A-03 | ASUMSI | Bukti bayar customer sebelum verifikasi manual. | Rekomendasi MVP: customer wajib mengunggah bukti bayar (gambar) dan nama pengirim. Admin hanya bisa verifikasi payment berstatus `SUBMITTED`. Admin tetap mencocokkan dengan mutasi QRIS. |
| A-04 | DIPUTUSKAN BOS | Output receipt berupa gambar (PNG), bukan PDF. Render server-side HTML ke PNG dari komponen/template receipt yang sudah ada di repo. | Komponen yang ada: `packages/ui/src/components/PrintReceipt.tsx` dan `apps/pos/src/components/ReceiptPreview.tsx`. Kanvas acuan 720px (D-06), tata letak struk, template terang; util/server-side render HTML ke PNG ditambahkan saat implementasi; detail package render dipilih saat implementasi. Verifikasi pembayaran harus atomik dengan pembuatan receipt gambar dan resi. Sediakan regenerasi idempoten bila file gagal dibuat. |
| A-05 | ASUMSI | Akun customer per tenant, bukan global. | Rekomendasi: akun customer disimpan per tenant agar selaras dengan white-label dan isolasi data. Customer tenant lain harus mendaftar ulang di storefront tenant baru. |
| A-06 | DIPUTUSKAN BOS | Siapa yang mengelola akun dan membership Re-Jastiper. | Admin Jastiper boleh mengundang/mendaftarkan Re-Jastiper ke tenantnya. Admin dapat membuat akun Re-Jastiper baru (nama, email, nomor HP, password awal) atau menambahkan akun Re-Jastiper yang sudah ada lewat email ke tenant sendiri. Super Admin tetap bisa mengelola seluruh akun dan membership. Admin Jastiper tidak boleh menambah/mengubah membership Admin Jastiper atau tenant lain. Penghapusan/suspend membership ditolak bila Re-Jastiper masih punya assignment aktif. Tidak ada notifikasi email/WA di MVP; kredensial awal diserahkan Admin secara langsung. |
| A-07 | DIPUTUSKAN BOS | Apakah customer melihat gambar bukti pembelian di tracking. | Tampilkan gambar bukti pembelian di tracking customer setelah verifikasi nomor HP, dengan peringatan privasi. Pelaksana wajib mengunggah bukti per order dan tidak boleh menampilkan data customer lain. Customer hanya melihat bukti milik ordernya. |
| A-08 | ASUMSI | Urutan status dan status Gagal/Kadaluarsa. | Rekomendasi: ikuti matriks §5. Admin Jastiper boleh menandai Gagal/Kadaluarsa dari semua status non-terminal dengan alasan wajib. Tidak ada refund otomatis di MVP; refund di luar sistem. |
| A-09 | ASUMSI | Ongkir, pajak, dan metode pengiriman. | Konsep baru hanya menyebut harga menu plus fee jastip. Rekomendasi MVP: tidak ada ongkir, pajak, atau modul pengiriman. Koordinasi serah terima dilakukan di luar sistem lewat catatan/kontak. |
| A-10 | ASUMSI | QRIS aktif wajib sebelum order. | Rekomendasi: checkout ditolak bila tenant belum punya QRIS aktif. Order menyimpan snapshot `qris_account_id`. Mengganti QRIS tidak mengubah QRIS pada order lama. |
| A-11 | ASUMSI | Jumlah Admin Jastiper per tenant di MVP. | Rekomendasi: satu Admin Jastiper aktif per tenant. Skema tetap mendukung multi-admin dengan melonggarkan partial unique index. |
| A-12 | ASUMSI | Format nomor resi, nomor receipt, dan order number. | Rekomendasi: nomor resi `JST-YYYYMMDD-XXXXXX`, receipt `RCP-YYYYMMDD-XXXXXX`, order `ORD-YYYYMMDD-XXXXXX`; unik global untuk resi dan receipt, unik per tenant untuk order. Retry bila terjadi tabrakan. |
| A-13 | ASUMSI | Penghapusan data. | Rekomendasi: order, payment, receipt, resi, dan history tidak pernah dihapus. Menu, Toko, QRIS, tenant, user, dan membership memakai soft delete/status. |
| A-14 | ASUMSI | Penyimpanan file bukti dan QRIS. | Rekomendasi: object storage privat untuk bukti bayar dan bukti pembelian dengan signed URL; QRIS boleh publik karena ditampilkan ke customer. Batas ukuran dan tipe file divalidasi. |
| A-15 | ASUMSI | Format uang dan waktu. | Rupiah integer tanpa desimal, disimpan dalam `integer`. Tanggal disimpan UTC, ditampilkan zona `Asia/Jakarta`. |
| A-16 | ASUMSI | Validasi status di database. | Rekomendasi: status disimpan sebagai string dengan validasi zod dan aturan transisi di service, agar salinan SQLite harness tetap kompatibel. Partial unique index hanya ada di PostgreSQL; aturan yang sama wajib dijaga di transaksi aplikasi. |
| R-01 | RISIKO | Verifikasi QRIS statis manual bisa salah cocok atau menerima bukti palsu. | Wajib bukti bayar dan nama pengirim. Admin mencocokkan nominal dan mutasi. Simpan audit verifikasi. QRIS dinamis dan callback otomatis masuk lanjutan. |
| R-02 | RISIKO | Tidak ada batas waktu otomatis membuat order menunggu pembayaran menumpuk. | Admin bisa menandai Gagal/Kadaluarsa manual. Dashboard menampilkan umur order Menunggu Pembayaran. Lanjutan: pengingat atau expiry otomatis. |
| R-03 | RISIKO | Klaim pool bersamaan oleh dua Re-Jastiper. | Wajib transaksi atomik dengan partial unique index assignment aktif per order. Kalah klaim mengembalikan `409`. |
| R-04 | RISIKO | Kebocoran data antar tenant. | Semua query tenant memakai `tenant_id` dari token/domain. Cross-tenant `404`. Test harness wajib mencakup akses lintas tenant dan Re-Jastiper multi-tenant. |
| R-05 | RISIKO | Bukti pembelian memuat data customer lain. | Sesuai A-07, gambar bukti pembelian tampil di tracking customer dengan peringatan privasi. Pelaksana wajib mengunggah bukti per order yang relevan dan hanya berisi data order tersebut. Sediakan mekanisme laporan/penyembunyian bila ditemukan data customer lain. |
| R-06 | RISIKO | Receipt atau resi gagal dibuat setelah pembayaran diverifikasi. | Buat receipt, resi, dan perubahan status dalam satu transaksi. Bila generator file gagal, rollback atau retry idempoten sebelum status berubah. |
| R-07 | RISIKO | Perubahan katalog global memengaruhi order lama. | Snapshot harga, fee, nama menu, dan Toko ke `order_items`. Order tidak membaca harga terkini. |
| R-08 | RISIKO | Re-Jastiper menyalahgunakan akses ke data customer. | Pool menyembunyikan kontak sebelum klaim. Re-Jastiper hanya melihat order yang di-assign/diklaim di tenant aktif. Lanjutan: rating, audit, dan pembatasan. |
| R-09 | RISIKO | White-label bocor ke marketplace. | Tidak ada endpoint daftar tenant publik, tidak ada link lintas tenant, dan tidak ada fitur pilih jastiper. Test route dan UI wajib menjaga aturan ini. |
| R-10 | RISIKO | File upload berbahaya atau terlalu besar. | Validasi tipe MIME dan ekstensi, batas ukuran, nama file acak, simpan di luar web root atau object storage privat. |
| R-11 | RISIKO | Dark mode melanggar kontras atau menyebabkan flash tema saat load. | Token dark terpisah untuk setiap surface; cek kontras AA semua pasangan di `design/check.mjs`; terapkan tema sebelum paint; uji 390px dan 1280px di kedua tema. |

### 11.1 Pertanyaan Terbuka untuk Bos

Semua pertanyaan PRD sudah dijawab Bos (2026-12-30):

- **A-01 Fee**: flat Rupiah per unit quantity, satu nilai per tenant. Harga menu
  asli dan fee jastip ditampilkan terpisah.
- **A-02 Tracking**: cocokkan nomor HP yang dinormalisasi ke `+62` tanpa OTP.
  Rate limit wajib. OTP WhatsApp masuk fitur lanjutan.
- **A-04 Receipt**: gambar (PNG), bukan PDF, dirender server-side dari
  komponen/template receipt yang ada di repo. Detail package render dipilih saat
  implementasi.
- **A-06 Membership**: Admin Jastiper boleh mengundang/mendaftarkan Re-Jastiper
  ke tenantnya. Super Admin tetap mengelola seluruh akun dan membership.
- **A-07 Bukti pembelian**: tampilkan gambar bukti pembelian di tracking customer
  dengan peringatan privasi.

Tidak ada pertanyaan terbuka produk. Keputusan desain i13-i15 (D-01 masuk MVP,
D-03 dark mode wajib, D-02 dan D-04 sampai D-09 disetujui) dicatat di §11.2.
Asumsi bertanda [ASUMSI] berlaku sebagai default MVP. PRD siap untuk implementasi.

### 11.2 Keputusan Desain dan Asumsi yang Disetujui (i13-i15)

| ID | Keputusan | Dampak MVP |
|---|---|---|
| D-01 | `/admin/reports` masuk MVP; AJ-17 pindah dari Lanjutan ke Wajib MVP. | Route `/admin/reports`, endpoint laporan Admin, permission `report:read`, navigasi sidebar dan mobile sheet, plus test case laporan. |
| D-02 | Storefront memakai header ringkas + sticky cart bar tanpa bottom tab bar. | Tidak ada bottom tab bar di storefront; backoffice tetap bottom nav + sheet di mobile. |
| D-03 | Dark mode wajib di MVP, menggantikan usulan awal terang saja. | Token gelap terpisah untuk storefront dan backoffice, toggle tema, persistensi, tanpa flash, kontras AA di kedua tema; receipt PNG tetap template terang. |
| D-04 | `resolveTenantBrand()` menjaga kontras AA. | Warna mentah tenant disimpan; token brand turunan dipakai di UI, termasuk varian tema gelap. |
| D-05 | Font Plus Jakarta Sans dan JetBrains Mono via `next/font/google`. | Dimuat di aplikasi; fallback system-ui/monospace. |
| D-06 | Receipt PNG kanvas acuan 720px, tata letak struk. | Selaraskan dengan komponen receipt saat implementasi render PNG. |
| D-07 | Custom domain di Super Admin read-only, label "Belum tersedia di MVP". | Tidak ada form/aksi tambah custom domain di MVP; route domain tetap ada. |
| D-08 | Pool Re-Jastiper hanya ringkasan item, catatan, waktu; tanpa nama/HP/alamat customer. | API pool dan UI pool tidak mengirim data pribadi customer sebelum klaim. |
| D-09 | Laporan performa MVP hanya ringkasan order per status dan per Re-Jastiper. | Tidak ada laporan per menu/Toko, tren, atau ekspor di MVP. |

---

## 12. Rekomendasi Teknologi MVP

Validasi terhadap stack repo saat ini.

| Komponen | Rekomendasi | Status |
|---|---|---|
| Backend runtime | Express 4 + Prisma 5 + PostgreSQL (Neon) | **Tetap** |
| Source of truth data | `packages/shared-types/prisma/schema.prisma` | **Tetap**, tetapi model di-reset total sesuai `docs/DATA_MODEL.md` |
| Autentikasi | `packages/auth` dengan jose + bcryptjs, access 15 menit, refresh 7 hari | **Tetap**, reset role dan klaim `activeTenantId`; pisahkan token customer; `JWT_SECRET` wajib di produksi tanpa fallback |
| Satu Prisma client | Export dari modul bersama, bukan `new PrismaClient()` per route | **Tetap**, perbaiki saat reset |
| API client | `packages/api-client` dengan React Query | **Tetap**, hook baru untuk admin, re-jastiper, storefront |
| UI | `packages/ui` komponen dan Storybook | **Tetap**, reset ke sistem desain NOTA dan token light + dark. Wajib AA di kedua tema |
| Backoffice | `apps/dashboard` Next.js 14 App Router | **Tetap**, diubah menjadi dashboard multi-role: Super Admin, Admin Jastiper, Re-Jastiper |
| Storefront customer | `apps/pos` diganti menjadi `apps/storefront` (Next.js 14 App Router) | **Ganti**. Halaman POS resto dihapus. Storefront mobile-first, resolusi host/domain, publik |
| Katalog & model lama | `Restaurant`, `JastipRuleGlobal`, `JastipRuleTenant`, `JastipRuleTier`, `Settings`, pos order fields | **Hapus/diganti** oleh model baru |
| Role lama | `SUPER_ADMIN`, `ADMIN_TENANT`, `STAFF` | **Diganti** menjadi platform `SUPER_ADMIN`, membership `ADMIN_JASTIPER` dan `RE_JASTIPER`, serta customer per tenant |
| Fee engine lama | Aturan `PER_UNIT`, `PER_MULTIPLE`, `PER_ORDER`, `TIERED` | **Diganti** fee jastip flat Rupiah per unit di level tenant |
| File storage | Object storage S3-compatible untuk produksi, disk lokal untuk dev | **Baru**, perlu keputusan dependency/penyedia |
| Receipt generator | Output gambar (PNG), render server-side HTML ke PNG dari komponen/template receipt repo; kanvas 720px; detail package saat implementasi | **Tetap/reuse + util render baru**, lihat A-04. Bukan PDF |
| Tema dan aksesibilitas | Token NOTA light + dark (`--surface-*`, `--text-*`, `--status-*`, brand turunan), `data-theme` + `prefers-color-scheme`, toggle tersimpan, WCAG AA | **Baru/wajib**, lihat D-03 dan §8.5 |
| Laporan Admin | Query agregat dari `orders` dan `assignments`; tanpa tabel baru | **Baru** untuk `/admin/reports`, scope D-09 |
| Hosting | Backend Render, database Neon, frontend Vercel dengan wildcard subdomain `*.<PLATFORM_BASE_DOMAIN>` | **Tetap**, sesuaikan domain |
| Harness | `scripts/harness/**` | **Perlu ditulis ulang** untuk kontrak konsep baru; jangan andalkan harness lama |
| Antrian/worker | Tidak diperlukan di MVP | Hindari dulu; receipt dibuat sinkron dalam request verifikasi |

Catatan migrasi:

- Backend dan schema lama tidak bisa dipakai sebagian. Reset schema dan route lebih
  aman daripada menambal model POS resto.
- Prisma tetap dipakai. Harness SQLite tetap perlu diperhatikan: jangan memakai
  `mode: 'insensitive'` atau raw SQL Postgres-only di jalur yang diuji harness.
- Seed baru dibuat setelah schema baru. Seed lama (19 restoran, 279 menu) tidak
  mencerminkan konsep baru.

---

## 13. Kriteria Selesai MVP (Garis Besar)

Belum menjadi test case final. Kriteria ini dipakai untuk menyusun test case QA
setelah PRD disetujui.

- Tenant baru bisa dibuat Super Admin dengan subdomain platform dan diaktifkan.
- Domain tenant me-resolve ke tenant yang benar. Tenant non-aktif tidak bisa diakses.
- Storefront menampilkan katalog tenant dengan harga menu asli dan fee jastip
  terpisah, serta total yang dihitung server-side.
- Guest dan customer akun bisa checkout, melihat QRIS, dan mengunggah bukti bayar.
- Admin Jastiper bisa verifikasi dan menolak pembayaran.
- Verifikasi pembayaran membuat receipt gambar (PNG) dan satu nomor resi dalam
  transaksi atomik.
- Customer bisa tracking dengan link unik atau nomor resi plus verifikasi nomor HP.
- Admin Jastiper bisa memproses sendiri, assign manual, dan menandai selesai/gagal.
- Re-Jastiper multi-tenant bisa memilih tenant aktif, klaim pool, dan unggah bukti.
- Dua Re-Jastiper tidak bisa mengklaim order yang sama.
- Semua akses lintas tenant mengembalikan `404`.
- Super Admin hanya mengelola platform dan monitoring read-only.
- Tidak ada halaman atau endpoint marketplace daftar jastiper.
- Tidak ada perubahan status Gagal/Kadaluarsa otomatis.
- Semua halaman utama berfungsi di mobile dan tidak ada tautan mati.
- Admin Jastiper membuka `/admin/reports` dan melihat ringkasan order per status
  serta performa Re-Jastiper untuk rentang tanggal tenantnya. Re-Jastiper dan
  Super Admin tidak bisa mengakses laporan Admin tenant.
- Storefront dan backoffice mendukung tema terang dan gelap: mengikuti preferensi
  sistem, bisa diubah manual, pilihan bertahan setelah reload, tidak ada flash
  tema, dan semua teks/kontrol memenuhi kontras AA di kedua tema.
- Sistem desain NOTA dipakai: harga menu dan fee jastip terpisah, receipt PNG
  kanvas 720px template terang, dan warna brand tenant lolos
  `resolveTenantBrand()`.
