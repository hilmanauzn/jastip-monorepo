# Rancangan API — Platform Jastip Multi-Tenant White-Label

**Status**: Final v2.1 — disetujui Bos; laporan MVP dan dark mode  
**Tanggal**: 2026-12-30  
**Pemilik**: pm / QA  
**Induk**: `PRD.md`

Dokumen ini merancang API baru sebagai pengganti endpoint konsep POS resto. Semua
path akhir berada di backend Express (`api.<PLATFORM_BASE_DOMAIN>` atau domain API
yang disepakati).

---

## 1. Konvensi Umum

### 1.1 Format Response

Sukses:

```json
{
  "success": true,
  "data": {},
  "meta": { "page": 1, "limit": 20, "total": 100 }
}
```

Gagal:

```json
{
  "success": false,
  "error": {
    "code": "ORDER_INVALID_STATUS",
    "message": "Status order tidak mengizinkan aksi ini",
    "details": {}
  }
}
```

### 1.2 Kontrak Error

| HTTP | Arti |
|---|---|
| `400` | Validasi input gagal (zod) atau aturan bisnis ringan |
| `401` | Belum login atau token tidak valid |
| `403` | Sudah login tetapi role/permission tidak cukup |
| `404` | Data tidak ditemukan atau milik tenant lain |
| `409` | Konflik status, klaim pool kalah, duplikat unik, transisi tidak sah |
| `413` | File terlalu besar |
| `429` | Rate limit tracking atau endpoint sensitif |

Semua handler async wajib menangkap rejection. Express 4 tidak menangkap rejection
async dan proses bisa mati.

### 1.3 Autentikasi

- Staff memakai `Authorization: Bearer <accessToken>` atau cookie httpOnly.
- Access token berlaku 15 menit. Refresh token berlaku 7 hari.
- Access token staff berisi `userId`, `platformRole`, `activeTenantId`, dan
  `membershipRole`.
- Token staff access, refresh dan pilih tenant wajib membawa `sessionVersion` yang cocok dengan akun. Suspend global dan perubahan role membatalkan sesi lama. Aktivasi ulang tidak memulihkan sesi. Token tanpa versi ditolak `401`.
- Token customer membawa `customerId`, `tenantId` dan `loginSequence`. Token tanpa urutan login ditolak `401`. Token customer tidak boleh memanggil API staff.
- Jika access token kedaluwarsa, pilih login ulang, keluar lokal, atau cabut sesi lewat refresh token. Logout hanya mencabut sesi peminta dan sesi lebih lama pada akun dan tenant yang sama.
- Checkout dan unggah bukti tidak beralih otomatis ke mode tamu.
- Jika server tidak mengonfirmasi logout, browser menghapus sesi lokal dan memperingatkan pengguna. Sesi di perangkat lain bisa tetap aktif.
- Tracking memakai token tracking jangka pendek (30 menit) terikat `orderId` dan
  `tenantId`.
- `password_hash` tidak pernah muncul di response.
- Password baru wajib minimal 6 karakter dan maksimal 72 byte UTF-8 untuk semua role. Bootstrap Super Admin tetap minimal 16 karakter. Input yang terlalu panjang mendapat `400`. Login akun lama tidak berubah.
- Akses lintas tenant mengembalikan `404`.

### 1.4 Permission Per Aksi

Route mutasi memeriksa permission spesifik. Contoh nama permission:

- `order:read`, `order:verify_payment`, `order:reject_payment`, `order:ready`,
  `order:assign`, `order:start`, `order:complete`, `order:fail`,
  `proof:upload`
- `qris:read`, `qris:create`, `qris:activate`
- `menu:read`, `menu:manage_tenant`, `menu:manage_custom`, `menu:manage_global`
- `tenant:manage`, `domain:manage`, `store:manage`, `user:manage`,
  `membership:manage`
- `report:read` (laporan Admin Jastiper, hanya tenant aktif)
- `monitoring:read`

Permission baca tidak pernah mengizinkan create, update, atau delete.

---

## 2. Resolusi Tenant (Middleware)

### 2.1 Identitas Host

- Storefront tenant: `<slug>.<PLATFORM_BASE_DOMAIN>`.
- Backoffice: `admin.<PLATFORM_BASE_DOMAIN>`.
- API: `api.<PLATFORM_BASE_DOMAIN>`.
- `PLATFORM_BASE_DOMAIN` dibaca dari environment.

### 2.2 Urutan Resolusi

**A. Route staff `/api/admin/*` dan `/api/rejastiper/*`**

1. Verifikasi token staff.
2. Ambil `activeTenantId` dan `membershipRole` dari token.
3. Pastikan membership `ACTIVE` di `tenant_memberships` dan tenant `ACTIVE`
   (kecuali endpoint baca profil).
4. Abaikan `tenantId` dari query atau body.
5. Super Admin ditolak di route ini dengan `403`.

**B. Route Super Admin `/api/super-admin/*`**

1. Verifikasi token staff dan `platform_role = SUPER_ADMIN`.
2. Scope query adalah platform. Tenant target diambil dari parameter path.

**C. Route publik storefront `/api/storefront/*`**

1. Ambil host dari `X-Forwarded-Host`, lalu `Host`, atau `X-Tenant-Host` untuk
   panggilan lintas origin dari storefront.
2. Normalisasi: lowercase, buang port.
3. Cari `domains` dengan `hostname = host`, `status = ACTIVE`, dan tenant
   `status = ACTIVE`.
4. Bila tidak ditemukan dan host berakhiran `.<PLATFORM_BASE_DOMAIN>`, ambil label
   pertama sebagai `slug` lalu cari `tenants` aktif dengan domain platform aktif.
5. Bila tidak ditemukan, balas `404 TENANT_NOT_FOUND`.
6. `X-Tenant-Host` hanya diterima di route `/api/storefront/*`. Header ini tidak
   diterima di route staff atau Super Admin.
7. Di environment non-production, `X-Tenant-Host: <slug>.localhost` atau query
   `?tenant=<slug>` boleh dipakai untuk development. Di production query tenant
   dimatikan.

**D. Route customer auth dan tracking**

1. Resolve tenant dari host seperti C.
2. Customer token wajib punya `tenantId` yang sama dengan tenant hasil resolusi.
   Bila berbeda, balas `404`.
3. Tracking token wajib punya `tenantId` yang sama dan `orderId` milik tenant itu.
   Bila berbeda, balas `404`.

### 2.3 Konsekuensi

- Host yang tidak dikenal atau tenant nonaktif tidak membuka data apa pun.
- Storefront tidak punya endpoint daftar tenant publik. Tidak ada marketplace.
- CORS mengizinkan origin backoffice dan wildcard subdomain platform aktif. Custom
  domain nanti ditambahkan berdasarkan tabel `domains`.

---

## 3. Auth Staff

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| `POST` | `/api/auth/login` | Publik | Body `{ email, password }`. Mengembalikan data user, daftar membership, dan token |
| `POST` | `/api/auth/select-tenant` | selection token atau access token | Body `{ tenantId }`. Validasi membership aktif. Mengembalikan access token dan refresh token dengan `activeTenantId` dan `membershipRole` |
| `POST` | `/api/auth/refresh` | Refresh token | Menerbitkan access token baru. Refresh token menyimpan konteks tenant aktif atau user |
| `POST` | `/api/auth/logout` | Staff | Cabut versi sesi yang dikirim dan hapus cookie |
| `GET` | `/api/auth/me` | Staff | Profil, platform role, membership, tenant aktif |

Aturan login:

- Super Admin langsung mendapat token platform tanpa `activeTenantId`.
- User dengan satu membership langsung mendapat token tenant tersebut.
- Logout staff, suspend dan remove membership mencabut sesi akun di semua perangkat dan tenant. Login ulang diperlukan. Aktivasi ulang tidak memulihkan token access, refresh atau pilih tenant. Logout dengan token lama tidak membatalkan sesi baru.
- User dengan beberapa membership mendapat `requiresTenantSelection: true`, daftar
  `memberships[]` berisi `tenantId`, `slug`, `name`, `role`, dan token sementara
  ber-scope pilih tenant.
- Akun `SUSPENDED` ditolak `403`.
- Re-Jastiper bisa memanggil `/api/auth/select-tenant` lagi untuk berpindah tenant
  aktif. Token lama kedaluwarsa dalam maksimal 15 menit.
- Tidak ada registrasi publik. Super Admin membuat akun staff. Admin Jastiper
  dapat mendaftarkan akun Re-Jastiper baru atau menambahkan akun Re-Jastiper yang
  sudah ada ke tenantnya lewat `/api/admin/rejastipers`.

---

## 4. Storefront Publik dan Customer

Semua route di bawah ini memakai tenant dari resolusi host.

### 4.1 Konteks dan Katalog

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| `GET` | `/api/storefront/context` | Publik | Brand tenant: nama, logo, deskripsi, warna, kontak, kesiapan pembayaran |
| `GET` | `/api/storefront/catalog` | Publik | Daftar menu etalase tenant, filter `storeId`, `category`, `q` |
| `POST` | `/api/storefront/orders` | Publik atau customer | Buat order |
| `GET` | `/api/storefront/orders/:accessToken` | Pemegang token order | Ringkasan order, status, timeline, QRIS, payment, receipt, resi |
| `POST` | `/api/storefront/orders/:accessToken/payments` | Pemegang token order | Unggah bukti bayar |
| `GET` | `/api/storefront/orders/:accessToken/receipt` | Pemegang token order | Unduh receipt gambar (PNG) bila sudah terbit |

Detail katalog:

- Setiap item mengembalikan `menuId`, `name`, `description`, `imageUrl`,
  `category`, `store` (bila ada), `price`, `jastipFeePerItem`, `isAvailable`.
- `price` berasal dari `menus.price`. `jastipFeePerItem` berasal dari
  `tenants.jastip_fee_per_item`. API tidak mengirim satu harga gabungan; UI wajib
  menampilkan harga menu dan fee jastip secara terpisah.
- Hanya menu `is_active`, `tenant_menus.is_available`, dan store aktif.

Detail buat order:

Body:

```json
{
  "attemptKey": "<64 digit hex kecil dari 32 byte acak>",
  "items": [
    { "menuId": "menu_id", "quantity": 2, "notes": "tanpa sambal" }
  ],
  "customer": {
    "name": "Nama",
    "phone": "08123456789",
    "note": "catatan order"
  }
}
```

Server wajib:

- Normalisasi nomor HP ke `+62...`.
- Validasi semua item milik tenant dan tersedia.
- Batasi order hingga 100 baris dan total Rp1 sampai Rp2.147.483.647. Sebelum checkout, hitung tinggi receipt dengan ruang untuk nama pengirim 120 karakter. Jika melebihi 12.000 piksel, kembalikan `400 RECEIPT_TOO_LONG` tanpa membuat order.
- Checkout dan pembayaran hanya menerima tamu tanpa header Authorization. Token customer tidak valid menghasilkan `401`. Token tenant lain menghasilkan `404`.
- Menghitung ulang harga dan fee dari database. Harga dari client diabaikan.
- Menolak checkout bila tenant belum punya QRIS aktif.
- Buat `attemptKey` baru dengan generator acak kriptografis untuk setiap checkout. Rahasiakan kunci seperti token order. Jangan catat di log atau URL.
- Simpan order, item dan riwayat dalam satu transaksi. Database hanya menyimpan hash kunci, payload dan token. Permintaan pertama menghasilkan `201`.
- Jika respons hilang, kirim ulang kunci dan payload yang sama sebagai pembeli asli. Server mengembalikan `200` dengan order, status terkini, QRIS awal dan token yang sama. Perubahan harga atau ketersediaan tidak mengubah hasil.
- Kunci yang sama dengan tenant, pembeli, atau payload berbeda menghasilkan `409 CHECKOUT_CONFLICT` tanpa token. Bandingkan kontak dan item setelah validasi. Abaikan harga dari client.
- Buka checkout di tab, tenant, dan akun asal. Tamu harus mengonfirmasi sebelum melihat data tersimpan. Menutup tab dapat menghilangkan akses pemulihan.
- Setelah `400`, koreksi data dengan kunci yang sama. Jika data awal sudah diproses, `409 CHECKOUT_CONFLICT` mengarahkan pengguna untuk mencoba lagi dengan data awal. Keranjang baru tetap utuh.
- Browser menyimpan percobaan sampai detail order dengan ID dan token yang sama berhasil dimuat. Jika navigasi gagal, buka kembali pesanan dari checkout.
- Mengisi `customer_id` hanya bila customer login di tenant tersebut. Guest
  menggunakan snapshot kontak di order.
- Mengembalikan `orderNumber`, `accessToken`, `grandTotal`, `subtotal`,
  `jastipTotal`, ringkasan QRIS (`qrisImageUrl`, `merchantName`), dan instruksi
  pembayaran.

Detail unggah bukti bayar:

- Multipart: `proof` (PNG, JPEG, WebP atau PDF), `senderName` (2–120 karakter), `note`. MIME harus sesuai isi file. Tolak bukti palsu atau terpotong sebelum menyimpan file.
- Hanya boleh saat order `WAITING_PAYMENT`.
- Ditolak `409` bila masih ada payment `SUBMITTED`.
- Boleh setelah payment sebelumnya `REJECTED`.
- Nominal payment diset server sama dengan `grand_total`.
- Mengembalikan payment berstatus `SUBMITTED`.

### 4.2 Tracking Customer

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| `POST` | `/api/storefront/tracking/verify` | Publik | Body `{ resiNumber?, trackingToken?, phone }`. Validasi kecocokan nomor HP dan order di tenant |
| `GET` | `/api/storefront/tracking/order` | Tracking token atau customer token | Status order, timeline, resi, receipt, bukti pembelian, alasan gagal |

Aturan:

- Minimal satu dari `resiNumber` atau `trackingToken` wajib ada.
- Nomor HP dinormalisasi lalu dicocokkan dengan `orders.customer_phone`.
- Verifikasi MVP tanpa OTP: cukup nomor HP cocok. OTP WhatsApp masuk fitur
  lanjutan. Rate limit wajib.
- Respons sukses berisi `trackingAccessToken` berlaku 30 menit, terikat order dan
  tenant. Token ini tidak memberi akses ke order lain.
- Data tracking menyertakan gambar bukti pembelian order tersebut dengan
  peringatan privasi (keputusan A-07). Hanya bukti milik order itu yang tampil.
- Rate limit percobaan verify untuk mencegah tebak nomor HP.
- Link unik customer berbentuk
  `https://<slug>.<PLATFORM_BASE_DOMAIN>/track/<rawTrackingToken>`. Halaman tetap
  meminta nomor HP sebelum data tampil.
- Customer yang login di tenant bisa membuka `/api/storefront/me/orders/:id`
  tanpa verifikasi nomor HP.

### 4.3 Auth Customer Per Tenant

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| `POST` | `/api/storefront/auth/register` | Publik | Body `{ name, phone, email?, password }`. Buat akun customer di tenant |
| `POST` | `/api/storefront/auth/login` | Publik | Body `{ identifier, password }`. `identifier` nomor HP atau email |
| `POST` | `/api/storefront/auth/refresh` | Customer refresh | Body `{ refreshToken }`. Token baru mempertahankan urutan login asal. |
| `POST` | `/api/storefront/auth/logout` | Customer Bearer access atau refresh | Cabut sesi peminta dan semua sesi yang lebih lama untuk akun di tenant ini. |
| `GET` | `/api/storefront/auth/me` | Customer | Profil customer |
| `GET` | `/api/storefront/me/orders` | Customer | Riwayat order milik customer di tenant |
| `GET` | `/api/storefront/me/orders/:id` | Customer | Detail order milik customer |

Aturan:

- Duplikat nomor HP atau email di tenant yang sama mengembalikan `409`.
- Registrasi membuat sesi pertama. Setiap login mendapat nomor berikutnya saat server memperbarui akun, bukan saat browser menerima respons.
- Logout menaikkan batas pencabutan sampai nomor sesi peminta. Login yang lebih baru tetap aktif walau permintaan logout lama tiba belakangan.
- Access dan refresh dari sesi yang dicabut ditolak `401`. Logout ulang dengan token yang masih sah secara tanda tangan dan masa berlaku mengembalikan `200` tanpa mencabut sesi baru. Token tenant lain mendapat `404`.
- Akun customer tenant A tidak valid di tenant B.
- Guest checkout tetap didukung tanpa akun.
- Order guest tidak otomatis dihubungkan ke akun baru di MVP.

---

## 5. Admin Jastiper

Semua route `/api/admin/*` membutuhkan membership `ADMIN_JASTIPER` aktif di tenant
dari token. Tenant lain di body atau query diabaikan.

### 5.1 Tenant, Pengaturan, dan Roster

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/admin/tenant` | Profil tenant, branding, fee jastip flat per unit, flag assign/pool |
| `PATCH` | `/api/admin/tenant` | Ubah nama, deskripsi, logo, warna, kontak, `jastipFeePerItem`, `allow_manual_assign`, `allow_pool_claim` |
| `GET` | `/api/admin/members?role=RE_JASTIPER` | Daftar Re-Jastiper aktif di tenant |
| `POST` | `/api/admin/rejastipers` | Body `{ email, name?, phone?, password? }`. Daftarkan akun Re-Jastiper baru atau tambahkan akun Re-Jastiper yang sudah ada ke tenant aktif |
| `PATCH` | `/api/admin/members/:membershipId` | Body `{ status }` untuk membership `RE_JASTIPER` di tenant aktif (`ACTIVE`, `SUSPENDED`, `REMOVED`) |
| `GET` | `/api/admin/dashboard/summary` | Jumlah order per status dan ringkasan hari ini |

Aturan:

- Admin tidak bisa mengubah `slug`, `status` tenant, atau domain. Itu wewenang
  Super Admin.
- `jastipFeePerItem` minimal 0 dan berlaku untuk semua menu tenant di MVP.
  Perubahan fee tidak mengubah order lama.
- `POST /api/admin/rejastipers`:
  - Jika email belum terdaftar, `name` dan `password` awal wajib. Sistem membuat
    akun `users` (`platform_role = MEMBER`) dan membership `RE_JASTIPER` aktif di
    tenant aktif dalam satu transaksi.
  - Jika email sudah terdaftar, sistem hanya menambahkan membership
    `RE_JASTIPER` aktif di tenant aktif. Email milik `SUPER_ADMIN` ditolak `409`.
  - Bila user sudah menjadi member tenant yang sama, balas `409`.
  - Admin Jastiper tidak bisa membuat atau mengubah membership `ADMIN_JASTIPER`
    dan tidak bisa menyentuh tenant lain.
- `PATCH /api/admin/members/:membershipId`:
  - Hanya untuk membership `RE_JASTIPER` di tenant aktif.
  - Suspend/remove ditolak `409` bila user masih punya assignment `ACTIVE`.
  - Response tidak pernah memuat `password_hash`.
- `GET /api/admin/members?role=RE_JASTIPER` mengembalikan nama, email, nomor HP,
  status membership, dan jumlah assignment aktif.

### 5.2 QRIS Tenant

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/admin/qris-accounts` | QRIS aktif dan riwayat |
| `POST` | `/api/admin/qris-accounts` | Multipart gambar QRIS, `label`, `merchantName`. Buat QRIS dan jadikan aktif |
| `POST` | `/api/admin/qris-accounts/:id/activate` | Aktifkan QRIS lama dan nonaktifkan yang sekarang |

Aturan:

- Terima JPEG atau PNG hingga 5 MiB dan 16 juta piksel. Periksa MIME, struktur, dan hasil dekode sebelum menyimpan. Jika validasi gagal, QRIS lama tetap aktif. Validasi ini tidak memeriksa isi kode QR.
- Transaksi mengganti QRIS aktif menjamin hanya satu `is_active = true` per tenant.
- Riwayat tidak dihapus.
- Order yang sudah dibuat tetap merujuk QRIS snapshot masing-masing.

### 5.3 Etalase dan Menu

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/admin/global-menus?search=&storeId=` | Cari menu global aktif untuk ditambahkan |
| `GET` | `/api/admin/tenant-menus` | Daftar etalase tenant dengan `price` dan `jastipFeePerItem` dari tenant |
| `POST` | `/api/admin/tenant-menus` | Body `{ menuId, isAvailable? }`. Tambahkan menu global ke etalase |
| `PATCH` | `/api/admin/tenant-menus/:id` | Ubah `isAvailable`, `sortOrder` |
| `DELETE` | `/api/admin/tenant-menus/:id` | Hapus menu dari etalase. Order lama tidak terpengaruh |
| `GET` | `/api/admin/custom-menus` | Daftar menu custom tenant |
| `POST` | `/api/admin/custom-menus` | Body `{ name, description?, category?, price, imageUrl?, storeId? }`. Buat menu custom dan etalase otomatis |
| `PATCH` | `/api/admin/custom-menus/:id` | Ubah menu custom milik tenant |
| `DELETE` | `/api/admin/custom-menus/:id` | Nonaktifkan menu custom (`is_active = false`) |

Aturan:

- Admin tidak bisa mengubah harga atau isi menu global. Admin hanya bisa
  menambah/menghapus dari etalase tenant dan mengatur fee.
- `storeId` menu custom harus Toko global yang aktif, atau `null` untuk menu
  berdiri sendiri.
- Validasi harga minimal 0 dan nama wajib.

### 5.4 Order dan Fulfillment

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/admin/orders` | Filter `status`, `from`, `to`, `search`, `page`, `limit`. Admin dan monitoring memakai tanggal `YYYY-MM-DD` WIB, termasuk hari terakhir. |
| `GET` | `/api/admin/orders/:id` | Detail order: item, payment, bukti pembelian, assignment, receipt, resi, timeline |
| `POST` | `/api/admin/orders/:id/payments/:paymentId/verify` | Verifikasi pembayaran. Atomik membuat receipt gambar (PNG) dan resi |
| `POST` | `/api/admin/orders/:id/payments/:paymentId/reject` | Body `{ reason }`. Tolak bukti bayar |
| `POST` | `/api/admin/orders/:id/ready` | `PAYMENT_VERIFIED` ke `READY_TO_PROCESS` |
| `POST` | `/api/admin/orders/:id/assign` | Body `{ assigneeUserId, expectedAssignmentId? }`. Assign/reassign manual saat `READY_TO_PROCESS` atau pemulihan `IN_PROCESS` sesuai §7.3 |
| `POST` | `/api/admin/orders/:id/start` | Admin proses sendiri. Buat assignment `SELF` dan ubah ke `IN_PROCESS` |
| `POST` | `/api/admin/orders/:id/proof-of-purchase` | Multipart bukti pembelian. Hanya untuk assignment `SELF` yang aktif |
| `POST` | `/api/admin/orders/:id/complete` | `PURCHASE_PROOF_UPLOADED` ke `COMPLETED` |
| `POST` | `/api/admin/orders/:id/fail` | Body `{ reason }`. Tandai `FAILED_EXPIRED` dari status non-terminal |
| `GET` | `/api/admin/orders/:id/receipt` | Unduh receipt gambar (PNG) |

Aturan aksi:

- Verify payment:
  - Order harus `WAITING_PAYMENT`; payment harus `SUBMITTED` milik order.
  - Payment menjadi `VERIFIED`, order menjadi `PAYMENT_VERIFIED`.
  - Buat `receipts` (gambar PNG dirender server-side dari komponen/template receipt)
  dan `resi_tracking` unik.
  - Tulis `order_status_history`.
  - Semua dalam satu transaksi. Jika receipt gagal dibuat, batalkan semua.
  - Untuk order lama, gunakan tata letak rapat jika perlu. Batasnya 200 baris, 1.024 karakter per kolom dan 12.000 piksel. Jika tidak muat, jangan ubah pembayaran. Hubungi operator untuk menangani order tersebut.
  - Bila sudah pernah diverifikasi, balas `409`.
- Reject payment:
  - Payment menjadi `REJECTED`, isi `rejection_reason`, `rejected_by`, `rejected_at`.
  - Order tetap `WAITING_PAYMENT`.
- Ready: hanya dari `PAYMENT_VERIFIED`.
- Assign:
  - Wajib `allow_manual_assign = true`. Status harus `READY_TO_PROCESS`, kecuali pemulihan `IN_PROCESS` tanpa penugasan aktif setelah pelepasan `ACCOUNT_SUSPENDED` (§7.3).
  - Assignee wajib membership `RE_JASTIPER` aktif tenant.
  - Untuk penugasan pertama, kosongkan `expectedAssignmentId`. Untuk mengganti pelaksana, kirim ID assignment aktif dari detail order. Jika tidak cocok, balas `409 ASSIGNMENT_CHANGED` tanpa mengubah penugasan.
  - Assignment aktif lama dilepas menjadi `RELEASED`, lalu assignment baru dibuat.
- Start (self):
  - Hanya saat `READY_TO_PROCESS`.
  - Bila sudah ada assignment aktif milik Re-Jastiper, balas `409`.
  - Buat assignment `SELF` untuk Admin lalu ubah ke `IN_PROCESS`.
- Upload bukti pembelian:
  - Hanya bila assignment aktif adalah Admin sendiri.
  - Hanya saat `IN_PROCESS` atau `PURCHASE_PROOF_UPLOADED`.
  - Upload pertama dari `IN_PROCESS` mengubah status ke
    `PURCHASE_PROOF_UPLOADED`.
- Complete:
  - Hanya dari `PURCHASE_PROOF_UPLOADED`.
  - Wajib ada minimal satu bukti pembelian.
  - Assignment aktif menjadi `COMPLETED`.
- Fail:
  - Dari semua status non-terminal.
  - Alasan wajib. Assignment aktif menjadi `RELEASED`. Menulis history.

### 5.5 Laporan Admin (`/admin/reports`)

Sesuai D-01 (route MVP) dan D-09 (scope MVP hanya ringkasan order per status dan
per Re-Jastiper). Semua angka dihitung server dari data tenant aktif.

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/admin/reports/summary?from=YYYY-MM-DD&to=YYYY-MM-DD` | Ringkasan order per status dan performa Re-Jastiper pada rentang tanggal |

Aturan:

- Wajib permission `report:read`; hanya membership `ADMIN_JASTIPER` aktif di tenant
  dari token. `tenantId` di query/body diabaikan. Re-Jastiper dan Super Admin
  mendapat `403`.
- `from` dan `to` opsional, format `YYYY-MM-DD`. Default 30 hari terakhir termasuk
  hari ini. Tanggal dihitung zona `Asia/Jakarta`; batas `from` inklusif dan `to`
  inklusif. `from > to` atau format salah dibalas `400`.
- Semua angka memakai order yang `created_at`-nya masuk rentang.
- PostgreSQL membaca order, penugasan dan anggota dari satu snapshot `RepeatableRead` agar perubahan status tidak memecah hitungan.
- `orders.byStatus` memuat ketujuh kode status, termasuk yang bernilai `0`.
- `orders.completedGrandTotal` dan `orders.completedJastipTotal` adalah jumlah
  snapshot `grand_total` dan `jastip_total` untuk order berstatus `COMPLETED` di
  rentang itu.
- `rejastipers` berisi membership `RE_JASTIPER` yang `ACTIVE` di tenant, diisi nol
  bila tidak punya order di rentang. Urutan: `completedOrders` menurun lalu nama
  menaik. Untuk setiap Re-Jastiper:
  - `completedOrders`: jumlah order unik di rentang yang saat ini `COMPLETED`
    dengan assignment `COMPLETED` ke user itu. Assignment `RELEASED` tidak dihitung;
  - `activeOrders`: jumlah order unik di rentang yang saat ini non-terminal
    dengan assignment `ACTIVE` ke user itu;
  - `lastActiveAt`: waktu aktivitas assignment terakhir user itu pada order di
    rentang, atau `null`.
- `self` berisi ringkasan yang sama untuk assignment `SELF` milik Admin Jastiper
  yang sedang login; bukan Re-Jastiper.
- Tidak mengembalikan data pribadi customer, daftar item, rekap per menu/Toko,
  atau file ekspor. Tidak ada endpoint laporan per menu/Toko/tren/ekspor di MVP.
- Laporan read-only; tidak ada mutasi. Gunakan query agregat yang kompatibel
  dengan SQLite harness; hindari raw SQL Postgres-only di jalur ini.

Contoh respons ringkas:

```json
{
  "success": true,
  "data": {
    "range": { "from": "2026-12-01", "to": "2026-12-30", "timezone": "Asia/Jakarta" },
    "orders": {
      "total": 20,
      "byStatus": {
        "WAITING_PAYMENT": 1,
        "PAYMENT_VERIFIED": 0,
        "READY_TO_PROCESS": 0,
        "IN_PROCESS": 0,
        "PURCHASE_PROOF_UPLOADED": 0,
        "COMPLETED": 18,
        "FAILED_EXPIRED": 1
      },
      "completedGrandTotal": 1240000,
      "completedJastipTotal": 210000
    },
    "rejastipers": [
      {
        "userId": "usr_rejastiper_1",
        "name": "Dimas Anggara",
        "completedOrders": 11,
        "activeOrders": 2,
        "lastActiveAt": "2026-12-30T08:02:00.000Z"
      }
    ],
    "self": {
      "completedOrders": 2,
      "activeOrders": 1,
      "lastActiveAt": "2026-12-30T07:40:00.000Z"
    }
  }
}
```

---

## 6. Re-Jastiper

Semua route `/api/rejastiper/*` membutuhkan membership `RE_JASTIPER` aktif di
tenant dari token. Akses ke order tenant lain atau order yang tidak di-assign
mengembalikan `404`.

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/rejastiper/dashboard/summary` | Ringkasan pool, order aktif, dan riwayat di tenant aktif |
| `GET` | `/api/rejastiper/pool` | Order `READY_TO_PROCESS` tanpa assignment aktif di tenant aktif bila `allow_pool_claim = true` |
| `POST` | `/api/rejastiper/pool/:orderId/claim` | Klaim order secara atomik |
| `GET` | `/api/rejastiper/orders` | Order yang di-assign/diklaim ke Re-Jastiper ini di tenant aktif |
| `GET` | `/api/rejastiper/orders/:id` | Detail order milik Re-Jastiper ini |
| `POST` | `/api/rejastiper/orders/:id/start` | `READY_TO_PROCESS` ke `IN_PROCESS` |
| `POST` | `/api/rejastiper/orders/:id/proof-of-purchase` | Upload bukti pembelian untuk order yang sedang dikerjakan |

Aturan:

- Respons klaim, detail, mulai dan unggah bukti pembelian tidak memuat pembayaran atau tautan bukti bayar. Bukti pembelian tetap tersedia.
- Timeline keempat respons hanya berisi `toStatus` dan `createdAt` per entri. Admin tetap menerima catatan dan metadata lengkap.
- Pool hanya menampilkan ringkasan item, nomor order, dan catatan order. Nama dan
  nomor HP customer disembunyikan sebelum klaim.
- Claim:
  - Cek `allow_pool_claim = true`, order `READY_TO_PROCESS` tenant aktif, belum ada
    assignment aktif.
  - Buat assignment `ACTIVE` dengan `source = POOL_CLAIM`, `assignee = Re-Jastiper`,
    `assigned_by = Re-Jastiper`.
  - Bila kalah cepat, balas `409 ORDER_ALREADY_CLAIMED`.
- Start dan unggah bukti memeriksa penugasan aktif sebelum status order. Bukan pemilik mendapat `404`, termasuk jika unggahan rusak. Pemilik dengan status tidak sesuai mendapat `409`.
- Upload bukti pembelian hanya oleh assignee aktif. Upload pertama mengubah status
  ke `PURCHASE_PROOF_UPLOADED`.
- Re-Jastiper tidak punya endpoint verify payment, complete, fail, assign,
  QRIS, menu, atau settings tenant. Upaya akses ditolak `403`.

---

## 7. Super Admin

Semua route `/api/super-admin/*` membutuhkan `platform_role = SUPER_ADMIN`.

### 7.1 Tenant dan Domain

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/super-admin/tenants` | Daftar tenant, filter status dan pencarian |
| `POST` | `/api/super-admin/tenants` | Body `{ name, slug, description? }`. Buat tenant dan domain platform utama |
| `GET` | `/api/super-admin/tenants/:id` | Detail tenant: profil, domain, anggota, QRIS aktif, ringkasan order |
| `PATCH` | `/api/super-admin/tenants/:id` | Ubah nama, deskripsi, slug? Perubahan slug harus memperbarui domain platform dalam transaksi |
| `POST` | `/api/super-admin/tenants/:id/activate` | Set tenant `ACTIVE` dan aktifkan domain utama |
| `POST` | `/api/super-admin/tenants/:id/suspend` | Set tenant `SUSPENDED`. Storefront berhenti melayani |
| `GET` | `/api/super-admin/tenants/:id/domains` | Daftar domain tenant |
| `POST` | `/api/super-admin/tenants/:id/domains` | Untuk custom domain nanti. Di MVP hanya platform subdomain yang aktif |
| `GET` | `/api/super-admin/domains` | Daftar domain platform |

Aturan:

- Membuat tenant otomatis membuat satu domain
  `<slug>.<PLATFORM_BASE_DOMAIN>` bertipe `PLATFORM_SUBDOMAIN`.
- Slug unik, valid, dan bukan slug terlarang.
- Tenant tidak dihapus. Nonaktifkan dengan suspend.
- Endpoint custom domain boleh ada tetapi berstatus belum diaktifkan di MVP atau
  dibalas `501` bila belum diimplementasikan. Jangan mengklaim custom domain
  berfungsi sebelum DNS/SSL ada.

### 7.2 Toko dan Katalog Global

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/super-admin/stores` | Daftar Toko global |
| `POST` | `/api/super-admin/stores` | Body `{ name, slug, description?, address?, imageUrl? }` |
| `PATCH` | `/api/super-admin/stores/:id` | Ubah data Toko |
| `DELETE` | `/api/super-admin/stores/:id` | Nonaktifkan Toko (`is_active = false`) |
| `GET` | `/api/super-admin/menus?scope=GLOBAL&storeId=&search=` | Daftar menu global |
| `POST` | `/api/super-admin/menus` | Buat menu global. Wajib `storeId`, `name`, `price` |
| `PATCH` | `/api/super-admin/menus/:id` | Ubah menu global aktif |
| `DELETE` | `/api/super-admin/menus/:id` | Nonaktifkan menu global (`is_active = false`) |

Aturan:

- Super Admin hanya mengubah menu `GLOBAL`.
- Perubahan harga menu global berlaku untuk order baru. Order lama memakai snapshot.

### 7.3 User dan Membership

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/super-admin/users` | Daftar akun staff, filter status dan pencarian |
| `POST` | `/api/super-admin/users` | Body `{ email, password, name, phone?, platformRole? }`. Default `MEMBER` |
| `GET` | `/api/super-admin/users/:id` | Detail akun dan membership |
| `PATCH` | `/api/super-admin/users/:id` | Ubah nama, nomor HP, atau status |
| `GET` | `/api/super-admin/tenants/:id/members` | Daftar membership tenant |
| `POST` | `/api/super-admin/tenants/:id/members` | Body `{ userId, role }`. Role `ADMIN_JASTIPER` atau `RE_JASTIPER` |
| `PATCH` | `/api/super-admin/tenants/:id/members/:membershipId` | Ubah status membership misalnya `SUSPENDED` atau `REMOVED` |

Aturan:

- Satu tenant hanya boleh punya satu Admin Jastiper aktif di MVP (`409` bila
  melanggar).
- Satu user Re-Jastiper boleh menjadi anggota beberapa tenant.
- Hanya `MEMBER` dapat memperoleh atau mengaktifkan membership. Akun `SUPER_ADMIN` aktif tidak boleh memiliki membership aktif, termasuk saat aktivasi ulang.
- Suspend global mengembalikan `409 ACTIVE_ASSIGNMENTS` bila ada penugasan aktif di tenant mana pun. Akun tetap aktif. Untuk risiko keamanan, Super Admin dapat mengirim `{ "status": "SUSPENDED", "emergency": true }`. Sistem mencabut akses dan melepas penugasan aktif dengan alasan `ACCOUNT_SUSPENDED` dalam satu transaksi. Status order, pembayaran dan bukti tetap utuh. Aktivasi ulang tidak memulihkan penugasan.
- Admin tenant harus memeriksa pembelian sebelum menugaskan ulang. Order `READY_TO_PROCESS` mengikuti aturan biasa. Untuk `IN_PROCESS` yang dilepas karena suspend dan tanpa pelaksana aktif, Admin dapat memakai `/assign` jika assign manual diizinkan. Pelaksana baru melanjutkan tanpa memulai ulang. Untuk `PURCHASE_PROOF_UPLOADED`, Admin dapat menyelesaikan order setelah memeriksa bukti. Penugasan yang dilepas tidak mendapat kredit selesai. Jika tidak bisa dilanjutkan, gunakan prosedur gagal dengan alasan.
- Membership tidak di-hard-delete bila sudah dirujuk assignment. Gunakan status.
- Mencabut membership yang masih punya assignment aktif ditolak `409` atau
  memerlukan pelepasan assignment dulu.
- Super Admin tidak bisa melihat password hash.
- Admin Jastiper juga bisa menambah/menghapus membership `RE_JASTIPER` di
  tenantnya sendiri lewat endpoint di §5.1. Batasnya tetap membership
  `RE_JASTIPER` di tenant aktif.

### 7.4 Monitoring Read-Only

| Method | Path | Keterangan |
|---|---|---|
| `GET` | `/api/super-admin/monitoring/summary` | Jumlah tenant aktif, order per status, order terbaru lintas tenant |
| `GET` | `/api/super-admin/monitoring/orders` | Filter `tenantId`, `status`, `from`, `to`, `search`, pagination |
| `GET` | `/api/super-admin/monitoring/orders/:id` | Detail order lintas tenant tanpa aksi tulis |

Aturan:

- Monitoring read-only. Tidak ada endpoint Super Admin untuk verify payment,
  complete, fail, assign, atau mengubah QRIS tenant.
- Detail monitoring menampilkan metadata order dan status. File bukti bayar dan
  bukti pembelian tidak diekspos secara default. Bila nanti dibutuhkan untuk
  support, buat permission khusus dan audit akses.

---

## 8. Upload File

| Jenis file | Disimpan di | Akses |
|---|---|---|
| Logo tenant, gambar menu, QRIS statis | Object storage publik atau signed URL jangka panjang | Publik sesuai storefront |
| Bukti bayar customer | Object storage privat | Admin Jastiper tenant, customer pemilik order, pemegang token order |
| Bukti pembelian | Object storage privat | Admin Jastiper tenant, pelaksana terkait, customer lewat tracking |

Aturan upload:

- Batas ukuran disepakati, misalnya 5 MB per file.
- Tipe yang diterima: JPEG, PNG, WebP, atau PDF untuk bukti. QRIS gambar JPEG/PNG.
  Receipt keluar sebagai PNG, bukan PDF.
- Validasi MIME dan magic bytes, bukan hanya ekstensi.
- Bukti bayar dan pembelian harus bisa dibaca. Gambar maksimal 16 juta piksel termasuk semua frame. PDF maksimal 20 halaman. Periksa isi setiap halaman.
- Server menjalankan satu dekoder per proses. Jika sibuk, kembalikan `429 PROOF_BUSY`. Batasi waktu hingga 5 detik dan heap JavaScript hingga 96 MiB. Di Linux, hentikan proses bila penggunaan memori terukur melampaui 256 MiB.
- Jika bukti rusak atau melebihi batas dekoder, kembalikan `400 INVALID_PROOF` sebelum menyimpan file atau mengubah order.
- Nama file acak. Jangan pakai nama asli customer.
- Jangan pernah menyajikan file privat lewat URL tanpa otorisasi.

---

## 9. Endpoint yang Sengaja Tidak Ada

- Daftar publik tenant atau jastiper.
- Pilih jastiper atau request jastiper tertentu.
- CRUD aturan jastip lama (`PER_UNIT`, `PER_MULTIPLE`, `PER_ORDER`, `TIERED`).
- POS restoran staff.
- Verifikasi pembayaran otomatis atau callback PJSP di MVP.
- Timeout/pembatalan otomatis order.
- Super Admin mengubah status order atau memverifikasi pembayaran tenant.
- Akses Re-Jastiper ke data tenant non-aktif atau tenant lain.
- Laporan Admin per menu/Toko, tren, atau ekspor CSV/Excel di MVP (D-09).
- Re-Jastiper atau Super Admin membuka `/api/admin/reports/summary`.
