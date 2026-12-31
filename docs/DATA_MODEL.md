# Rancangan Struktur Data — Platform Jastip Multi-Tenant White-Label

**Status**: Final v2.1 — disetujui Bos; laporan MVP dan dark mode  
**Tanggal**: 2026-12-30  
**Pemilik**: pm / QA  
**Induk**: `PRD.md`

Dokumen ini menggantikan seluruh model Prisma konsep lama (POS resto). Nama tabel
dan kolom ditulis dalam `snake_case` agar mudah dibaca sebagai skema SQL. Saat
implementasi Prisma, pilih satu gaya penamaan yang konsisten dan pakai `@@map`/`@map`
bila perlu.

Konvensi:

- Primary key: `id text` berisi cuid.
- Uang: `integer` Rupiah, tanpa desimal.
- Waktu: `timestamptz`, disimpan UTC.
- Status: `text` dengan daftar nilai yang divalidasi zod dan service. Tidak memakai
  enum Prisma agar salinan SQLite harness tetap kompatibel.
- Semua tabel milik tenant punya `tenant_id`. Semua query tenant wajib memfilter
  `tenant_id`.
- Tidak ada hard delete untuk order, payment, receipt, resi, history, atau assignment.
  Data master memakai status aktif/nonaktif.

---

## 1. Daftar Tabel

| Kelompok | Tabel | Pemilik / scope |
|---|---|---|
| Platform | `tenants` | Super Admin |
| Platform | `domains` | Super Admin |
| Akun | `users` | Platform |
| Akun | `tenant_memberships` | Platform, menghubungkan user dan tenant |
| Katalog global | `stores` | Super Admin |
| Katalog | `menus` | Global: Super Admin. Custom: Admin Jastiper tenant |
| Katalog | `tenant_menus` | Admin Jastiper tenant |
| Customer | `customers` | Akun customer per tenant |
| Order | `orders` | Tenant |
| Order | `order_items` | Tenant (snapshot) |
| Pembayaran | `payments` | Tenant |
| Receipt | `receipts` | Tenant |
| Tracking | `resi_tracking` | Tenant |
| Audit | `order_status_history` | Tenant |
| Fulfillment | `assignments` | Tenant |
| Fulfillment | `proof_of_purchase` | Tenant |
| Pembayaran tenant | `qris_accounts` | Admin Jastiper tenant |
| Pembayaran tenant | `settlement_accounts` | Fondasi PJSP (lanjutan) |

---

## 2. Relasi Utama

- `tenants` 1 — N `domains`
- `tenants` 1 — N `tenant_memberships` N — 1 `users`
- `tenants` 1 — N `menus` (hanya `scope = TENANT_CUSTOM`)
- `tenants` 1 — N `tenant_menus` N — 1 `menus`
- `tenants` 1 — N `customers`
- `tenants` 1 — N `orders`
- `stores` 1 — N `menus` (menu global; menu custom opsional)
- `orders` 1 — N `order_items`
- `orders` 1 — N `payments`
- `orders` 1 — 1 `receipts` (terbit setelah verifikasi)
- `orders` 1 — 1 `resi_tracking` (terbit setelah verifikasi)
- `orders` 1 — N `assignments` (maksimal satu `ACTIVE`)
- `orders` 1 — N `proof_of_purchase`
- `orders` 1 — N `order_status_history`
- `orders` N — 1 `qris_accounts` (snapshot QRIS saat checkout)
- `orders` N — 1 `customers` (nullable untuk guest)
- `receipts` 1 — 1 `payments` (payment terverifikasi)
- `users` 1 — N `assignments` (sebagai assignee)
- `qris_accounts` 1 — N `orders`
- `settlement_accounts` N — 1 `tenants`

---

## 3. Detail Tabel

### 3.1 `tenants`

Satu tenant adalah satu brand usaha jastip milik Admin Jastiper.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `name` | text | Wajib, nama brand storefront |
| `slug` | text | Wajib, unik, huruf kecil, angka, tanda hubung; dipakai untuk subdomain |
| `status` | text | `ONBOARDING`, `ACTIVE`, `SUSPENDED`; default `ONBOARDING` |
| `description` | text | Nullable, deskripsi storefront |
| `logo_url` | text | Nullable |
| `primary_color` | text | Nullable, hex warna brand |
| `contact_whatsapp` | text | Nullable, kontak customer |
| `jastip_fee_per_item` | integer | Wajib, default 0, minimal 0, Rupiah flat per unit item. Satu nilai per tenant di MVP |
| `allow_manual_assign` | boolean | Wajib, default `true` |
| `allow_pool_claim` | boolean | Wajib, default `true` |
| `settings` | jsonb | Nullable, preferensi tampilan non-kritis |
| `created_by_user_id` | text FK `users.id` | Nullable |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- `UNIQUE (slug)`.
- `CHECK (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])?$')` di PostgreSQL.
- Slug terlarang divalidasi aplikasi: `www`, `admin`, `api`, `app`, `dashboard`,
  `auth`, `login`, `register`, `track`, `status`, `help`, `support`.
- Tenant tidak di-hard-delete. Nonaktifkan lewat `status = 'SUSPENDED'`.

### 3.2 `domains`

Memetakan hostname ke tenant. Tabel ini sudah siap untuk custom domain, walaupun
MVP hanya memakai subdomain platform.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `hostname` | text | Wajib, unik, huruf kecil tanpa port |
| `type` | text | `PLATFORM_SUBDOMAIN`, `CUSTOM` |
| `is_primary` | boolean | Wajib, default `false` |
| `status` | text | `ACTIVE`, `PENDING`, `FAILED`, `DISABLED`; default `PENDING` |
| `verification_token` | text | Nullable, untuk custom domain nanti |
| `verified_at` | timestamptz | Nullable |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- `UNIQUE (hostname)`.
- `INDEX (tenant_id)`.
- Partial unique: `UNIQUE (tenant_id) WHERE is_primary = true`.
- Saat tenant dibuat, sistem membuat satu domain `PLATFORM_SUBDOMAIN`:
  `<slug>.<PLATFORM_BASE_DOMAIN>`, `is_primary = true`, `status = 'ACTIVE'` bila
  tenant aktif.
- Resolusi domain hanya menerima domain `ACTIVE` milik tenant `ACTIVE`.

### 3.3 `users`

Akun staff platform. Role tenant tidak disimpan di sini, tetapi di
`tenant_memberships`.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `email` | text | Wajib, unik, normalize lowercase |
| `password_hash` | text | Wajib, bcrypt |
| `name` | text | Wajib |
| `phone` | text | Nullable, format E.164 |
| `platform_role` | text | `SUPER_ADMIN` atau `MEMBER`; default `MEMBER` |
| `status` | text | `ACTIVE`, `SUSPENDED`; default `ACTIVE` |
| `session_version` | integer | Default 0. Bertambah saat suspend global atau perubahan role untuk mencabut token staff lama. |
| `last_login_at` | timestamptz | Nullable |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- `UNIQUE (email)`.
- `INDEX (platform_role, status)`.
- `password_hash` tidak pernah diserialisasi ke response.
- User `SUPER_ADMIN` tidak wajib punya membership. User `MEMBER` butuh membership
  aktif untuk mengakses data tenant.
- Super Admin dapat membuat akun staff apa pun. Admin Jastiper dapat mendaftarkan
  akun Re-Jastiper baru atau menambahkan akun Re-Jastiper yang sudah ada ke
  tenantnya.
- User tidak di-hard-delete bila sudah dirujuk data transaksi. Gunakan
  `status = 'SUSPENDED'`.

### 3.4 `tenant_memberships`

Menghubungkan akun staff ke tenant. Inilah sumber role Admin Jastiper dan
Re-Jastiper, sekaligus fondasi Re-Jastiper multi-tenant.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `user_id` | text FK `users.id` | Wajib |
| `role` | text | `ADMIN_JASTIPER`, `RE_JASTIPER` |
| `status` | text | `ACTIVE`, `SUSPENDED`, `REMOVED`; default `ACTIVE` |
| `created_by_user_id` | text FK `users.id` | Nullable, Super Admin atau Admin Jastiper yang menambah |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |
| `removed_at` | timestamptz | Nullable |

Constraint:

- `UNIQUE (tenant_id, user_id)`. Satu user punya satu role per tenant.
- `INDEX (user_id)`.
- `INDEX (tenant_id)`.
- Partial unique MVP: `UNIQUE (tenant_id) WHERE role = 'ADMIN_JASTIPER' AND status = 'ACTIVE'`.
  Satu tenant satu Admin Jastiper aktif. Constraint ini boleh dilonggarkan untuk
  multi-admin tanpa mengubah kolom.
- Satu user `RE_JASTIPER` boleh punya banyak baris `ACTIVE` di tenant berbeda.
- User tidak boleh punya dua role di tenant yang sama.
- Admin Jastiper boleh menambah atau mengubah status membership `RE_JASTIPER` di
  tenant sendiri. Admin Jastiper tidak boleh mengelola membership `ADMIN_JASTIPER`
  atau tenant lain.
- Menambah membership untuk email baru membuat akun `users` (`platform_role =
  MEMBER`) dan membership `RE_JASTIPER` dalam satu transaksi.
- Suspend/remove membership ditolak bila user masih punya assignment `ACTIVE`.

### 3.5 `stores`

Toko/master merchant global di katalog platform. Toko tidak punya QRIS dan tidak
mengelola order.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `name` | text | Wajib |
| `slug` | text | Wajib, unik |
| `description` | text | Nullable |
| `address` | text | Nullable |
| `image_url` | text | Nullable |
| `is_active` | boolean | Default `true` |
| `created_by_user_id` | text FK `users.id` | Nullable |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- `UNIQUE (slug)`.
- Hanya Super Admin yang menulis.
- Soft delete lewat `is_active = false`. Bila dinonaktifkan, menu global terkait
  tidak tampil di katalog publik.

### 3.6 `menus`

Katalog menu global dan menu custom tenant dalam satu tabel.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `scope` | text | `GLOBAL`, `TENANT_CUSTOM` |
| `tenant_id` | text FK `tenants.id` | Nullable; wajib untuk `TENANT_CUSTOM` |
| `store_id` | text FK `stores.id` | Nullable; wajib untuk `GLOBAL`; opsional untuk `TENANT_CUSTOM` |
| `name` | text | Wajib |
| `description` | text | Nullable |
| `category` | text | Nullable, kategori bebas untuk filter |
| `price` | integer | Wajib, minimal 0, harga katalog Rupiah |
| `image_url` | text | Nullable |
| `is_active` | boolean | Default `true` |
| `created_by_user_id` | text FK `users.id` | Nullable |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- `CHECK ((scope = 'GLOBAL' AND tenant_id IS NULL AND store_id IS NOT NULL) OR (scope = 'TENANT_CUSTOM' AND tenant_id IS NOT NULL))`.
- `CHECK (price >= 0)`.
- `INDEX (tenant_id)`.
- `INDEX (store_id)`.
- `INDEX (scope, is_active)`.
- `INDEX (tenant_id, is_active)`.
- Harga menu global hanya diubah Super Admin. Admin Jastiper tidak boleh mengubah
  harga menu global; margin tenant hanya lewat fee jastip.
- Menu custom boleh terkait `store_id` atau berdiri sendiri (`store_id = NULL`).
- Menu custom hanya boleh dikelola tenant pemiliknya.
- Soft delete lewat `is_active = false`. Order lama memakai snapshot.

### 3.7 `tenant_menus`

Etalase menu yang dijual satu tenant. Fee jastip tidak disimpan per menu;
fee berasal dari `tenants.jastip_fee_per_item`.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `menu_id` | text FK `menus.id` | Wajib |
| `is_available` | boolean | Default `true` |
| `sort_order` | integer | Default 0 |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- `UNIQUE (tenant_id, menu_id)`.
- `INDEX (menu_id)`.
- Aturan aplikasi: menu harus `GLOBAL` yang aktif atau `TENANT_CUSTOM` milik
  tenant yang sama.
- Fee efektif = `tenants.jastip_fee_per_item` (flat Rupiah per unit quantity).
- Harga jual item = `menus.price` (tidak ada override harga; margin hanya fee).
- UI wajib menampilkan harga menu dan fee jastip secara terpisah, bukan satu
  harga gabungan.
- Saat Admin membuat menu custom, sistem membuat baris `tenant_menus` otomatis
  dalam transaksi yang sama.
- Storefront hanya menampilkan baris dengan `tenant_menus.is_available = true`,
  `menus.is_active = true`, dan Toko aktif bila menu terkait Toko.

### 3.8 `customers`

Akun customer opsional per tenant. Guest checkout tidak membuat baris di tabel ini.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `name` | text | Wajib |
| `phone` | text | Wajib, dinormalisasi `+62...` |
| `email` | text | Nullable, lowercase |
| `password_hash` | text | Wajib untuk akun |
| `login_sequence` | integer | Urutan login terakhir. Nilai awal 1 saat registrasi. |
| `revoked_through` | integer | Batas sesi yang dicabut, termasuk nomor ini. Nilai awal 0. |
| `status` | text | `ACTIVE`, `SUSPENDED`; default `ACTIVE` |
| `last_login_at` | timestamptz | Nullable |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- `UNIQUE (tenant_id, phone)`.
- `UNIQUE (tenant_id, email)`. PostgreSQL mengizinkan banyak `NULL`.
- `INDEX (tenant_id)`.
- Akun customer hanya berlaku di tenant tersebut. Token customer menyimpan
  `tenantId`, `customerId` dan `loginSequence`. Sesi aktif jika nomornya lebih besar dari `revoked_through` dan tidak melebihi `login_sequence`.
- `password_hash` tidak pernah diserialisasi.

### 3.9 `orders`

Header order customer beserta snapshot kontak, total, status, dan QRIS.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `order_number` | text | Wajib, format `ORD-YYYYMMDD-XXXXXX`, unik per tenant |
| `customer_id` | text FK `customers.id` | Nullable; hanya terisi bila checkout login |
| `customer_name` | text | Wajib, snapshot |
| `customer_phone` | text | Wajib, snapshot, format `+62...` |
| `customer_note` | text | Nullable |
| `status` | text | Default `WAITING_PAYMENT`; lihat daftar status |
| `subtotal` | integer | Wajib, minimal 0, total harga menu |
| `jastip_total` | integer | Wajib, minimal 0, total fee jastip |
| `grand_total` | integer | Wajib, minimal 0, `subtotal + jastip_total` |
| `qris_account_id` | text FK `qris_accounts.id` | Wajib saat checkout; snapshot QRIS yang ditampilkan |
| `access_token_hash` | text | Wajib, unik; hash token link order customer |
| `failure_reason` | text | Nullable, alasan gagal/kadaluarsa untuk customer |
| `failed_by_user_id` | text FK `users.id` | Nullable |
| `failed_at` | timestamptz | Nullable |
| `paid_verified_at` | timestamptz | Nullable |
| `ready_at` | timestamptz | Nullable |
| `processing_started_at` | timestamptz | Nullable |
| `proof_uploaded_at` | timestamptz | Nullable |
| `completed_at` | timestamptz | Nullable |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Nilai `status`: `WAITING_PAYMENT`, `PAYMENT_VERIFIED`, `READY_TO_PROCESS`,
`IN_PROCESS`, `PURCHASE_PROOF_UPLOADED`, `COMPLETED`, `FAILED_EXPIRED`.

Constraint:

- `UNIQUE (tenant_id, order_number)`.
- `UNIQUE (access_token_hash)`.
- `INDEX (tenant_id, status)`.
- `INDEX (tenant_id, created_at)`.
- `INDEX (customer_id)`.
- `INDEX (qris_account_id)`.
- `CHECK (subtotal >= 0 AND jastip_total >= 0 AND grand_total = subtotal + jastip_total)`.
- `qris_account_id` disimpan saat order dibuat. Ganti QRIS aktif tidak mengubah
  order lama.
- Tidak ada field kedaluwarsa otomatis. Gagal/Kadaluarsa hanya lewat aksi Admin.

### 3.10 `order_items`

Item order dengan snapshot harga dan fee. Order lama tidak boleh berubah ketika
katalog berubah.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib, sama dengan order |
| `order_id` | text FK `orders.id` | Wajib |
| `menu_id` | text FK `menus.id` | Nullable; referensi saja |
| `store_id` | text FK `stores.id` | Nullable; snapshot Toko |
| `store_name` | text | Nullable; snapshot nama Toko |
| `menu_name` | text | Wajib; snapshot |
| `menu_price` | integer | Wajib, minimal 0; snapshot harga satuan |
| `jastip_fee_per_item` | integer | Wajib, minimal 0; snapshot fee per unit |
| `quantity` | integer | Wajib, minimal 1 |
| `line_total` | integer | Wajib, `(menu_price + jastip_fee_per_item) * quantity` |
| `notes` | text | Nullable, catatan item |
| `created_at` | timestamptz | Default now |

Constraint:

- `INDEX (order_id)`.
- `INDEX (tenant_id)`.
- `INDEX (menu_id)`.
- `CHECK (quantity >= 1 AND menu_price >= 0 AND jastip_fee_per_item >= 0)`.
- `CHECK (line_total = (menu_price + jastip_fee_per_item) * quantity)`.
- Tidak boleh diubah atau dihapus setelah order dibuat.

### 3.11 `payments`

Percobaan pembayaran QRIS statis milik customer. Satu order bisa punya beberapa
percobaan; hanya satu yang boleh `SUBMITTED` dan satu yang boleh `VERIFIED`.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `order_id` | text FK `orders.id` | Wajib |
| `amount` | integer | Wajib, harus sama dengan `orders.grand_total` |
| `method` | text | Default `QRIS_STATIC` |
| `status` | text | `SUBMITTED`, `VERIFIED`, `REJECTED` |
| `proof_url` | text | Wajib, bukti bayar customer |
| `sender_name` | text | Wajib, nama pengirim |
| `customer_note` | text | Nullable |
| `submitted_at` | timestamptz | Default now |
| `verified_by_user_id` | text FK `users.id` | Nullable |
| `verified_at` | timestamptz | Nullable |
| `rejected_by_user_id` | text FK `users.id` | Nullable |
| `rejected_at` | timestamptz | Nullable |
| `rejection_reason` | text | Nullable |
| `external_ref` | text | Nullable, cadangan integrasi PJSP |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- `INDEX (tenant_id)`.
- `INDEX (order_id, status)`.
- `CHECK (amount > 0)`.
- Partial unique: satu payment `SUBMITTED` per order:
  `UNIQUE (order_id) WHERE status = 'SUBMITTED'`.
- Partial unique: satu payment `VERIFIED` per order:
  `UNIQUE (order_id) WHERE status = 'VERIFIED'`.
- Payment dibuat saat customer mengunggah bukti bayar. Sebelum itu order tetap
  `WAITING_PAYMENT` tanpa baris payment.
- Admin hanya bisa verifikasi payment berstatus `SUBMITTED` milik order
  `WAITING_PAYMENT`.
- Jika ditolak, order tetap `WAITING_PAYMENT` dan customer boleh membuat payment
  baru.

### 3.12 `receipts`

Receipt otomatis yang dibuat setelah verifikasi pembayaran.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `order_id` | text FK `orders.id` | Wajib, unik |
| `payment_id` | text FK `payments.id` | Wajib, unik |
| `receipt_number` | text | Wajib, unik global, format `RCP-YYYYMMDD-XXXXXX` |
| `generated_at` | timestamptz | Default now |
| `file_url` | text | Wajib setelah gambar receipt berhasil dibuat |
| `file_name` | text | Wajib, berekstensi `.png` |
| `mime_type` | text | Wajib `image/png`. Output berupa gambar, bukan PDF |
| `payload` | jsonb | Wajib, snapshot data receipt |
| `created_at` | timestamptz | Default now |

Constraint:

- `UNIQUE (order_id)`.
- `UNIQUE (payment_id)`.
- `UNIQUE (receipt_number)`.
- `INDEX (tenant_id)`.
- Dibuat sistem dalam transaksi yang sama dengan perubahan payment ke `VERIFIED`,
  perubahan status order ke `PAYMENT_VERIFIED`, dan pembuatan `resi_tracking`.
  Gambar receipt dirender server-side dari komponen/template receipt HTML repo
  menjadi PNG. Detail package render dipilih saat implementasi.
- Tidak diubah setelah terbit. Bila file gagal dibuat, verifikasi dibatalkan dan
  Admin bisa mencoba lagi.

### 3.13 `resi_tracking`

Nomor resi dan token tracking unik yang terbit setelah verifikasi pembayaran.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `order_id` | text FK `orders.id` | Wajib, unik |
| `resi_number` | text | Wajib, unik global, format `JST-YYYYMMDD-XXXXXX` |
| `tracking_token_hash` | text | Wajib, unik; hash token link tracking |
| `created_at` | timestamptz | Default now |

Constraint:

- `UNIQUE (order_id)`.
- `UNIQUE (resi_number)`.
- `UNIQUE (tracking_token_hash)`.
- `INDEX (tenant_id)`.
- Dibuat sistem bersamaan dengan receipt.
- Token mentah hanya dikembalikan saat verifikasi berhasil dan tidak disimpan.
- Customer bisa tracking dengan link token plus nomor HP, atau nomor resi plus
  nomor HP. Token tidak boleh mengakses order tenant lain.

### 3.14 `order_status_history`

Timeline status untuk audit dan halaman tracking customer.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `order_id` | text FK `orders.id` | Wajib |
| `from_status` | text | Nullable untuk status awal |
| `to_status` | text | Wajib |
| `actor_role` | text | `SYSTEM`, `CUSTOMER`, `ADMIN_JASTIPER`, `RE_JASTIPER` |
| `actor_user_id` | text FK `users.id` | Nullable |
| `actor_customer_id` | text FK `customers.id` | Nullable |
| `note` | text | Nullable, alasan gagal atau catatan verifikasi |
| `metadata` | jsonb | Nullable, misalnya `paymentId`, `receiptNumber`, `assignmentId` |
| `created_at` | timestamptz | Default now |

Constraint:

- `INDEX (order_id, created_at)`.
- `INDEX (tenant_id)`.
- Append-only. Tidak diubah atau dihapus.

### 3.15 `assignments`

Penugasan order ke pelaksana, baik Admin Jastiper sendiri, Re-Jastiper assign
manual, atau Re-Jastiper klaim pool.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `order_id` | text FK `orders.id` | Wajib |
| `assignee_user_id` | text FK `users.id` | Wajib |
| `assigned_by_user_id` | text FK `users.id` | Nullable; Admin untuk manual/self, Re-Jastiper untuk klaim |
| `source` | text | `MANUAL_ASSIGN`, `POOL_CLAIM`, `SELF` |
| `status` | text | `ACTIVE`, `RELEASED`, `COMPLETED`, `CANCELLED`; default `ACTIVE` |
| `assigned_at` | timestamptz | Default now |
| `released_at` | timestamptz | Nullable |
| `release_reason` | text | Nullable |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- Partial unique: `UNIQUE (order_id) WHERE status = 'ACTIVE'`. Satu order maksimal
  satu assignment aktif.
- `INDEX (tenant_id, assignee_user_id)`.
- `INDEX (order_id)`.
- Assignee wajib punya membership `ACTIVE` di tenant yang sama. Untuk
  `MANUAL_ASSIGN` dan `POOL_CLAIM`, role membership `RE_JASTIPER`. Untuk `SELF`,
  role membership `ADMIN_JASTIPER`.
- Klaim hanya saat `READY_TO_PROCESS`. Assign juga boleh untuk pemulihan `IN_PROCESS` sesuai API §7.3.
- Reassign melepas assignment aktif lama menjadi `RELEASED` lalu membuat baru
  dalam satu transaksi.
- Saat order `COMPLETED`, assignment aktif menjadi `COMPLETED`. Saat order
  `FAILED_EXPIRED`, assignment aktif menjadi `RELEASED`.
- Riwayat assignment tidak dihapus.

### 3.16 `proof_of_purchase`

Bukti pembelian barang yang diunggah pelaksana order.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `order_id` | text FK `orders.id` | Wajib |
| `uploaded_by_user_id` | text FK `users.id` | Wajib, harus assignee aktif |
| `file_url` | text | Wajib |
| `file_name` | text | Wajib |
| `mime_type` | text | Wajib |
| `size_bytes` | integer | Wajib, minimal 1 |
| `note` | text | Nullable |
| `created_at` | timestamptz | Default now |

Constraint:

- `INDEX (order_id, created_at)`.
- `INDEX (tenant_id)`.
- `INDEX (uploaded_by_user_id)`.
- Beberapa baris per order diperbolehkan. Upload pertama saat order `IN_PROCESS`
  mengubah status ke `PURCHASE_PROOF_UPLOADED`.
- Upload tambahan boleh selama order `PURCHASE_PROOF_UPLOADED` dan pelaku masih
  assignee aktif.
- Hanya assignee aktif yang boleh upload. Admin Jastiper harus membuat assignment
  `SELF` dulu bila ingin memproses sendiri.
- Gambar bukti pembelian ditampilkan ke customer di tracking order miliknya
  setelah verifikasi nomor HP, dengan peringatan privasi (keputusan A-07).
  Customer tidak boleh melihat bukti pembelian order lain.

### 3.17 `qris_accounts`

QRIS statis milik tenant. MVP hanya punya satu QRIS aktif, tetapi riwayat tetap
tersimpan dan tabel mendukung banyak QRIS.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `label` | text | Wajib, misalnya "QRIS Utama" |
| `merchant_name` | text | Nullable, nama merchant pada QRIS |
| `qris_image_url` | text | Wajib |
| `qris_payload` | text | Nullable, payload statis untuk integrasi nanti |
| `is_active` | boolean | Default `false` |
| `created_by_user_id` | text FK `users.id` | Wajib, Admin Jastiper |
| `deactivated_at` | timestamptz | Nullable |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- Partial unique: `UNIQUE (tenant_id) WHERE is_active = true`. Satu QRIS aktif
  per tenant.
- `INDEX (tenant_id)`.
- Mengganti QRIS berarti membuat baris baru atau mengaktifkan baris lama sambil
  menonaktifkan baris aktif saat ini, dalam satu transaksi. Riwayat tidak dihapus.
- Order lama tetap merujuk `qris_account_id` yang tersimpan.
- QRIS tidak boleh di-hard-delete bila sudah dirujuk order.

### 3.18 `settlement_accounts`

Fondasi integrasi PJSP. Belum ada fitur generate QRIS di MVP.

| Kolom | Tipe | Aturan |
|---|---|---|
| `id` | text PK | cuid |
| `tenant_id` | text FK `tenants.id` | Wajib |
| `provider` | text | Wajib, misalnya `PJSP` |
| `provider_account_ref` | text | Nullable, referensi merchant/akun di PJSP |
| `status` | text | `PENDING`, `ACTIVE`, `DISABLED`; default `PENDING` |
| `metadata` | jsonb | Nullable; jangan simpan secret mentah |
| `created_at` | timestamptz | Default now |
| `updated_at` | timestamptz | Wajib |

Constraint:

- `UNIQUE (tenant_id, provider)`.
- `INDEX (tenant_id)`.
- Tidak ada endpoint atau UI MVP yang mengaktifkan generate QRIS. Tabel hanya
  disiapkan agar skema tidak berubah saat integrasi PJSP dimulai.

### 3.19 Query Agregat Laporan Admin (Tanpa Tabel Baru)

Laporan `/admin/reports` (D-01, D-09) dihitung dari tabel yang sudah ada. Tidak
ada tabel laporan baru di MVP.

Sumber data:

- `orders`: filter `tenant_id`, rentang `created_at` (WIB), grouping `status`,
  dan jumlah `subtotal`, `jastip_total`, `grand_total` untuk status `COMPLETED`.
- `assignments`: join ke `orders.tenant_id` dan `orders.id`, grouping
  `assignee_user_id` dan `source = SELF` untuk ringkasan Admin sendiri.
- `tenant_memberships`: daftar membership `RE_JASTIPER` aktif tenant untuk baris
  laporan dan nama user.
- `users`: nama Re-Jastiper; jangan pernah ambil `password_hash` di query laporan.

Definisi hitungan (sama dengan `docs/API.md` §5.5):

- Hanya order dengan `orders.tenant_id = tenant aktif` dan `orders.created_at`
  dalam rentang `from` sampai `to` (inklusif, batas hari WIB).
- `completedOrders` per Re-Jastiper = jumlah `orders.id` unik di rentang yang
  berstatus `COMPLETED` dan punya assignment ke user tersebut.
- `activeOrders` per Re-Jastiper = jumlah `orders.id` unik di rentang yang
  berstatus non-terminal dan punya assignment `ACTIVE` ke user tersebut.
- `lastActiveAt` = nilai maksimum waktu aktivitas assignment user tersebut pada
  order di rentang, atau `null`.
- `self` memakai definisi yang sama untuk assignment `source = SELF` milik Admin
  Jastiper yang login.
- Laporan tidak memuat `customer_name`, `customer_phone`, `customer_id`, item
  menu, atau detail Toko.

Index pendukung yang sudah ada: `orders (tenant_id, status)`,
`orders (tenant_id, created_at)`, dan `assignments (tenant_id, assignee_user_id)`.
Query laporan wajib memakai `tenant_id` dan hindari N+1 per Re-Jastiper. Tidak
ada tabel, kolom, atau migrasi baru yang diperlukan.

---

## 4. Partial Unique Index dan Transaksi

PostgreSQL mendukung partial unique index. Salinan SQLite untuk harness tidak
mendukungnya, sehingga aturan yang sama wajib dijaga di transaksi aplikasi.

| Aturan | Partial unique PostgreSQL | Jaminan aplikasi |
|---|---|---|
| Satu QRIS aktif per tenant | `qris_accounts (tenant_id) WHERE is_active = true` | Transaksi nonaktifkan yang lama sebelum aktifkan yang baru |
| Satu assignment aktif per order | `assignments (order_id) WHERE status = 'ACTIVE'` | Conditional insert/update dalam transaksi; konflik menjadi `409` |
| Satu Admin Jastiper aktif per tenant | `tenant_memberships (tenant_id) WHERE role = 'ADMIN_JASTIPER' AND status = 'ACTIVE'` | Validasi saat menambah membership |
| Satu payment `SUBMITTED` per order | `payments (order_id) WHERE status = 'SUBMITTED'` | Cek payment aktif sebelum insert |
| Satu payment `VERIFIED` per order | `payments (order_id) WHERE status = 'VERIFIED'` | Verifikasi hanya dari `WAITING_PAYMENT` dan status `SUBMITTED` |
| Satu domain utama per tenant | `domains (tenant_id) WHERE is_primary = true` | Transaksi buat/ubah domain |

Transaksi wajib:

1. **Verifikasi pembayaran**: kunci/cek order `WAITING_PAYMENT`, payment
   `SUBMITTED`, ubah payment ke `VERIFIED`, ubah order ke `PAYMENT_VERIFIED`, buat
   receipt dan resi, tulis history. Semua sukses atau semua batal.
2. **Klaim pool**: cek order `READY_TO_PROCESS`, belum ada assignment aktif,
   `allow_pool_claim = true`, Re-Jastiper member aktif, lalu buat assignment
   `POOL_CLAIM`. Partial unique index menjadi penjaga terakhir.
3. **Assign/reassign manual**: cek order `READY_TO_PROCESS`, `allow_manual_assign =
   true`, target Re-Jastiper member aktif, lepas assignment aktif lama, buat
   assignment baru.
4. **Proses sendiri**: cek order `READY_TO_PROCESS`, tidak ada assignment aktif,
   buat assignment `SELF` untuk Admin Jastiper, ubah order ke `IN_PROCESS` dan isi
   `processing_started_at`.
5. **Ganti QRIS aktif**: nonaktifkan QRIS aktif lama, aktifkan QRIS baru, simpan
   riwayat.
6. **Buat menu custom**: insert `menus` (`TENANT_CUSTOM`) dan baris `tenant_menus`
   dalam satu transaksi.

---

## 5. Aturan Isolasi Tenant

1. Tabel tenant-owned: `tenant_memberships`, `tenant_menus`, `menus` dengan
   `scope = TENANT_CUSTOM`, `customers`, `orders`, `order_items`, `payments`,
   `receipts`, `resi_tracking`, `order_status_history`, `assignments`,
   `proof_of_purchase`, `qris_accounts`, `settlement_accounts`.
2. Tabel platform/global: `tenants`, `domains`, `users`, `stores`, `menus` dengan
   `scope = GLOBAL`.
3. Route staff tenant mengambil `tenant_id` dari JWT `activeTenantId`. Body dan
   query `tenantId` diabaikan.
4. Route storefront menentukan tenant dari resolusi domain/host. Customer token
   dan tracking token harus cocok dengan tenant itu.
5. Setiap query berdasarkan ID tenant-owned memakai filter `tenant_id` dan `id`.
   Data tenant lain mengembalikan `404`.
6. Re-Jastiper hanya bisa melihat order di tenant aktif yang menjadi assignment
   aktifnya, atau order pool tenant aktif sebelum klaim. Setelah pindah tenant,
   token baru diterbitkan.
7. Super Admin bisa membaca ringkasan lintas tenant untuk monitoring. Super Admin
   tidak bisa memanggil aksi tulis tenant.
8. Relasi anak tidak boleh lintas tenant. `order_items.tenant_id`,
   `payments.tenant_id`, `proof_of_purchase.tenant_id`, dan lain-lain wajib sama
   dengan `orders.tenant_id`; validasi di service dan transaksi.
9. `tenant_menus` hanya boleh merujuk menu global atau menu custom tenant sendiri.
10. `assignments` hanya boleh merujuk user dengan membership aktif di tenant yang
    sama.
11. File bukti bayar dan bukti pembelian disimpan privat. Akses file memakai signed
    URL atau pengecekan kepemilikan order/tenant di backend.
