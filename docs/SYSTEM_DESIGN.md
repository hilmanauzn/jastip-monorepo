# System Design — Platform Jastip Multi-Tenant White-Label

**Status**: Final MVP v1.0 (selaras PRD v2.0)  
**Tanggal**: 2026-12-30  
**Pemilik**: fullstack  
**Induk**: `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, `docs/PAGES.md`

Dokumen ini menjelaskan arsitektur teknis MVP: aplikasi, resolusi tenant, skema
data, kontrak API, alur transaksi, penyimpanan file, konfigurasi, dan rencana
harness. Detail produk tetap mengacu pada `PRD.md`.

---

## 1. Arsitektur MVP

```mermaid
flowchart LR
  subgraph Browser
    SF[Storefront<br/>slug.domain]
    BO[Backoffice<br/>admin.domain]
  end
  subgraph Apps
    ST[apps/storefront<br/>Next.js 14]
    DB[apps/dashboard<br/>Next.js 14]
    API[apps/backend<br/>Express 4 + Prisma]
  end
  subgraph Data
    PG[(PostgreSQL / Neon)]
    FS[(Local uploads dev<br/>S3-compatible prod)]
  end
  SF --> ST
  BO --> DB
  ST -->|REST + X-Tenant-Host| API
  DB -->|REST Bearer JWT| API
  API --> PG
  API --> FS
```

| Komponen | Peran | Catatan |
|---|---|---|
| `apps/storefront` | Storefront publik mobile-first | Menggantikan `apps/pos`. Host tenant `<slug>.<PLATFORM_BASE_DOMAIN>` (dev: `demo.localhost:4001`). |
| `apps/dashboard` | Backoffice multi-role | Satu app untuk Super Admin (`/super-admin/*`), Admin Jastiper (`/admin/*`), Re-Jastiper (`/rejastiper/*`), `/login`, `/select-tenant`. Host `admin.<PLATFORM_BASE_DOMAIN>`. |
| `apps/backend` | Express 4 REST API | `/api/*` + `/health`. Semua handler async dibungkus `asyncHandler`. |
| `packages/shared-types` | Prisma schema + seed + tipe | Source of truth schema di `packages/shared-types/prisma/schema.prisma` (PostgreSQL). |
| `packages/auth` | JWT, bcrypt, RBAC | Token staff/customer/tracking, permission map per action. |
| `packages/api-client` | Fetch client + React Query hooks | Header `X-Tenant-Host` untuk storefront; Bearer token untuk backoffice. |
| `packages/ui` | Komponen bersama + Storybook | Token/desain mengikuti pekerjaan designer; tidak diubah di reset ini. |
| `packages/config` | tsconfig, tailwind, eslint, prettier | Tetap. |

Prinsip:

- Satu backend, dua frontend. Tidak ada worker/antrian di MVP; receipt dirender
  sinkron di request verifikasi.
- Satu `PrismaClient` per proses dari `apps/backend/src/lib/prisma.ts`.
- Response envelope `{ success, data, meta? }` / `{ success:false, error }`.
- Error contract: `400` validasi, `401` auth, `403` permission, `404` tidak ada /
  beda tenant, `409` konflik status/klaim/duplikat, `413` file besar, `429` rate
  limit tracking.

---

## 2. Multi-Tenant dan Resolusi Domain

### 2.1 Tabel `domains`

Hostname → tenant. MVP hanya membuat satu domain `PLATFORM_SUBDOMAIN` per tenant
saat tenant dibuat: `<slug>.<PLATFORM_BASE_DOMAIN>` dengan `is_primary = true`.
Domain aktif hanya dilayani bila tenant berstatus `ACTIVE`. Custom domain sudah
disiapkan di tabel tetapi endpoint pembuatannya membalas `501 NOT_IMPLEMENTED`.

### 2.2 Resolusi per area

| Area route | Sumber tenant | Aturan |
|---|---|---|
| `/api/auth/*` | – | Login/refresh staff; tidak butuh tenant. |
| `/api/super-admin/*` | Platform | `platformRole = SUPER_ADMIN`; tenant target dari path. |
| `/api/admin/*` | JWT `activeTenantId` | Membership `ADMIN_JASTIPER` aktif + tenant `ACTIVE`; query/body `tenantId` diabaikan. |
| `/api/rejastiper/*` | JWT `activeTenantId` | Membership `RE_JASTIPER` aktif + tenant `ACTIVE`. |
| `/api/storefront/*` | Host/domain | `X-Forwarded-Host` → `Host` → `X-Tenant-Host` (hanya route storefront) → `?tenant=` (non-production). Normalisasi lowercase + buang port. Cari `domains` ACTIVE milik tenant ACTIVE. |
| Customer token | `tenantId` klaim | Wajib sama dengan tenant hasil resolusi; beda → `404`. |
| Tracking token | `tenantId` + `orderId` | Wajib cocok tenant dan order milik tenant. |

Detail resolusi storefront:

1. Ambil host; lowercase, buang port (`split(':')[0]`).
2. `domains.findUnique({ hostname })` dengan `status = ACTIVE`; join tenant `ACTIVE`.
3. Bila tidak ketemu dan host berakhiran `.<PLATFORM_BASE_DOMAIN>`, ambil label
   pertama sebagai slug → cari tenant aktif dengan domain platform aktif.
4. Di non-production, `X-Tenant-Host: demo.localhost` atau `?tenant=demo` diterima.
5. Tidak ketemu → `404 TENANT_NOT_FOUND`.

### 2.3 Isolasi data

- Semua tabel tenant-owned punya `tenant_id`; setiap query berdasarkan id memakai
  `where: { id, tenantId }`. Data tenant lain → `404`.
- Relasi anak wajib memakai `tenant_id` yang sama dengan parent (divalidasi
  service + transaksi).
- Re-Jastiper hanya melihat order dengan assignment aktif miliknya di tenant aktif,
  atau ringkasan pool (tanpa nama/HP customer) sebelum klaim.
- Super Admin hanya membaca lintas tenant untuk monitoring; route tulis/operasi
  tenant tetap `403`.

### 2.4 Seed demo

`packages/shared-types/prisma/seed.ts` membuat:

- Tenant `demo` (slug `demo`, domain `demo.localhost` untuk dev) + tenant `demo-2`
  untuk uji multi-tenant Re-Jastiper.
- `superadmin@jastip.test` / `password123` (`platformRole = SUPER_ADMIN`).
- `admin@demo.com` / `password123` (`ADMIN_JASTIPER` tenant demo).
- `rejastiper@demo.com` / `password123` (`RE_JASTIPER` di tenant demo dan
  `demo-2`).
- Toko global + menu global + menu custom, QRIS aktif contoh.

---

## 3. Skema Data / ERD

Detail kolom dan constraint ada di `docs/DATA_MODEL.md`; implementasi Prisma ada
di `packages/shared-types/prisma/schema.prisma`. Nama tabel/kolom di database
memakai `snake_case` lewat `@@map`/`@map`; field Prisma memakai `camelCase`.

Catatan implementasi:

- `id` semua tabel `String @id @default(cuid())`.
- Uang `Int` Rupiah; waktu `DateTime` UTC.
- Status `String` divalidasi zod + service (tidak memakai enum Prisma agar salinan
  SQLite harness kompatibel).
- Field JSON (`tenants.settings`, `receipts.payload`,
  `order_status_history.metadata`) memakai tipe Prisma `Json` → kolom `JSONB` di
  PostgreSQL. Salinan schema SQLite untuk harness mentransformasi tipe itu menjadi
  `String` (Prisma 5 SQLite belum mendukung `Json`); helper `lib/json.ts` menulis
  JSON string di SQLite dan objek di PostgreSQL dengan API yang sama.
- Partial unique index PostgreSQL (`assignments` aktif per order,
  `payments` SUBMITTED/VERIFIED per order, `qris_accounts` aktif per tenant,
  `tenant_memberships` satu Admin Jastiper aktif, `domains` satu primary) tetap
  dijaga transaksi aplikasi agar harness SQLite berperilaku sama, dan
  didokumentasikan di migration SQL Postgres:
  `packages/shared-types/prisma/migrations/20261230120100_postgres_partial_indexes_checks/`
  (partial unique index + CHECK constraint) di atas baseline
  `20261230120000_platform_jastip_init/` (tabel + kolom JSONB).

```mermaid
erDiagram
  TENANTS ||--o{ DOMAINS : has
  TENANTS ||--o{ TENANT_MEMBERSHIPS : has
  USERS ||--o{ TENANT_MEMBERSHIPS : joins
  TENANTS ||--o{ MENUS : owns_custom
  STORES ||--o{ MENUS : catalog
  TENANTS ||--o{ TENANT_MENUS : showcases
  MENUS ||--o{ TENANT_MENUS : listed
  TENANTS ||--o{ CUSTOMERS : has
  TENANTS ||--o{ ORDERS : has
  ORDERS ||--o{ ORDER_ITEMS : contains
  ORDERS ||--o{ PAYMENTS : attempts
  ORDERS ||--o| RECEIPTS : issues
  PAYMENTS ||--o| RECEIPTS : proves
  ORDERS ||--o| RESI_TRACKING : ships
  ORDERS ||--o{ ORDER_STATUS_HISTORY : logs
  ORDERS ||--o{ ASSIGNMENTS : assigned
  USERS ||--o{ ASSIGNMENTS : assignee
  ORDERS ||--o{ PROOF_OF_PURCHASE : evidence
  TENANTS ||--o{ QRIS_ACCOUNTS : owns
  QRIS_ACCOUNTS ||--o{ ORDERS : snapshot
  TENANTS ||--o{ SETTLEMENT_ACCOUNTS : pjsp
  CUSTOMERS ||--o{ ORDERS : places
```

### 3.1 Ringkasan relasi

- `tenants` 1—N `domains`, `tenant_memberships`, `tenant_menus`, `customers`,
  `orders`, `qris_accounts`, `settlement_accounts`; 1—N `menus`
  (`scope = TENANT_CUSTOM`).
- `users` 1—N `tenant_memberships`; `assignments`; `receipts`/`payments` punya FK
  aktor (`verified_by_user_id`, `rejected_by_user_id`, `failed_by_user_id`).
- `stores` 1—N `menus` (`scope = GLOBAL`).
- `orders` 1—N `order_items`, `payments`, `assignments`, `proof_of_purchase`,
  `order_status_history`; 1—1 `receipts`, `resi_tracking`.
- `orders` N—1 `qris_accounts` (snapshot); N—1 `customers` (nullable guest).

### 3.2 Unique / index penting

| Tabel | Constraint |
|---|---|
| `tenants` | `UNIQUE(slug)` |
| `domains` | `UNIQUE(hostname)`, `INDEX(tenant_id)` |
| `users` | `UNIQUE(email)`, `INDEX(platform_role, status)` |
| `tenant_memberships` | `UNIQUE(tenant_id, user_id)`, `INDEX(user_id)`, `INDEX(tenant_id)` |
| `stores` | `UNIQUE(slug)` |
| `menus` | `INDEX(tenant_id)`, `INDEX(store_id)`, `INDEX(scope, is_active)`, `INDEX(tenant_id, is_active)` |
| `tenant_menus` | `UNIQUE(tenant_id, menu_id)`, `INDEX(menu_id)` |
| `customers` | `UNIQUE(tenant_id, phone)`, `UNIQUE(tenant_id, email)`, `INDEX(tenant_id)` |
| `orders` | `UNIQUE(tenant_id, order_number)`, `UNIQUE(access_token_hash)`, `INDEX(tenant_id, status)`, `INDEX(tenant_id, created_at)`, `INDEX(customer_id)`, `INDEX(qris_account_id)` |
| `order_items` | `INDEX(order_id)`, `INDEX(tenant_id)`, `INDEX(menu_id)` |
| `payments` | `INDEX(tenant_id)`, `INDEX(order_id, status)` |
| `receipts` | `UNIQUE(order_id)`, `UNIQUE(payment_id)`, `UNIQUE(receipt_number)`, `INDEX(tenant_id)` |
| `resi_tracking` | `UNIQUE(order_id)`, `UNIQUE(resi_number)`, `UNIQUE(tracking_token_hash)`, `INDEX(tenant_id)` |
| `order_status_history` | `INDEX(order_id, created_at)`, `INDEX(tenant_id)` |
| `assignments` | `INDEX(tenant_id, assignee_user_id)`, `INDEX(order_id)` |
| `proof_of_purchase` | `INDEX(order_id, created_at)`, `INDEX(tenant_id)`, `INDEX(uploaded_by_user_id)` |
| `qris_accounts` | `INDEX(tenant_id)` |
| `settlement_accounts` | `UNIQUE(tenant_id, provider)`, `INDEX(tenant_id)` |

---

## 4. Kontrak API dan Otorisasi

Path lengkap ada di `docs/API.md`. Ringkasan modul:

| Prefix | Auth | Fungsi utama |
|---|---|---|
| `/api/auth` | Publik/token | `login`, `select-tenant`, `refresh`, `logout`, `me` |
| `/api/storefront` | Host tenant; token order/customer/tracking | `context`, `catalog`, `orders`, `orders/:token`, `orders/:token/payments`, `orders/:token/receipt`, `tracking/verify`, `tracking/order`, `auth/register|login|logout|me`, `me/orders` |
| `/api/admin` | Staff + `ADMIN_JASTIPER` aktif | tenant, members/rejastipers, dashboard, qris-accounts, global-menus, tenant-menus, custom-menus, orders + aksi status, receipt |
| `/api/admin/reports` | Staff `ADMIN_JASTIPER` + permission `report:read` | `GET /summary?from&to` — ringkasan order per 7 status + total nilai/fee order selesai + performa Re-Jastiper aktif + `self` (SELF) dalam rentang WIB; tanpa PII customer, menu/Toko, tren, atau ekspor (D-09). Detail & rencana UI/dark mode di `docs/PLAN_REPORTS_DARKMODE.md`. |
| `/api/rejastiper` | Staff + `RE_JASTIPER` aktif | dashboard, pool, pool/:orderId/claim, orders, orders/:id, start, proof-of-purchase |
| `/api/super-admin` | Staff `platformRole=SUPER_ADMIN` | tenants, domains, stores, menus global, users, memberships, monitoring read-only |

### 4.1 Auth staff

- Login: verifikasi email/password (bcrypt). User `SUSPENDED` → `403`.
  - `SUPER_ADMIN` → access + refresh token platform (tanpa `activeTenantId`).
  - Satu membership `ACTIVE` → access + refresh dengan `activeTenantId` dan
    `membershipRole`.
  - >1 membership → `requiresTenantSelection: true`, `memberships[]`, dan
    `selectionToken` (10 menit).
- `POST /api/auth/select-tenant` menerima selection/access token + `{ tenantId }`;
  validasi membership `ACTIVE`; terbitkan access/refresh baru.
- Access 15 menit, refresh 7 hari. Re-Jastiper bisa `select-tenant` untuk pindah.
- `JWT_SECRET` wajib di production: modul auth melempar error saat startup/jalan bila
  `NODE_ENV=production` dan `JWT_SECRET` kosong. Fallback hanya untuk non-production.

### 4.2 Token customer & tracking

- Customer: access 15 menit + refresh 7 hari, klaim `{ kind:'customer',
  customerId, tenantId }`; tidak bisa dipakai di route staff.
- Tracking: token JWT 30 menit `{ kind:'tracking', orderId, tenantId }` diterbitkan
  setelah verifikasi nomor HP cocok.
- Order access token: string acak 32 byte hex; database menyimpan SHA-256 hash;
  token mentah hanya dikembalikan sekali saat checkout dan tidak disimpan.

### 4.3 Permission per aksi (`packages/auth`)

| Role | Permission |
|---|---|
| `SUPER_ADMIN` | `tenant:manage`, `domain:manage`, `store:manage`, `menu:manage_global`, `user:manage`, `membership:manage`, `monitoring:read` |
| `ADMIN_JASTIPER` | `tenant:read`, `tenant:update`, `membership:manage`, `qris:read`, `qris:create`, `qris:activate`, `menu:read`, `menu:manage_tenant`, `menu:manage_custom`, `order:read`, `order:verify_payment`, `order:reject_payment`, `order:ready`, `order:assign`, `order:start`, `order:complete`, `order:fail`, `proof:upload`, `proof:read`, `receipt:read` |
| `RE_JASTIPER` | `pool:read`, `pool:claim`, `order:read`, `order:start`, `proof:upload`, `proof:read`, `receipt:read` |

Route mutasi memanggil `requirePermission(role, '<aksi>')`; permission baca tidak
pernah mengizinkan mutasi. Route admin menolak Super Admin (`403`), route
super-admin menolak membership role (`403`), route rejastiper menolak admin (`403`).

### 4.4 Validasi & rate limit

- Semua body/query divalidasi zod → `400`.
- Rate limiter in-memory sederhana per host+route untuk
  `POST /api/storefront/tracking/verify` (mis. 10 percobaan / 5 menit/IP) → `429`.
- Nomor HP dinormalisasi ke `+62...` sebelum disimpan/dicocokkan.

---

## 5. Alur Utama (Sequence)

### 5.1 Checkout customer

```mermaid
sequenceDiagram
  participant C as Customer
  participant ST as Storefront
  participant API as Backend
  participant DB as PostgreSQL
  C->>ST: Pilih menu, isi keranjang, checkout
  ST->>API: POST /api/storefront/orders (X-Tenant-Host)
  API->>API: resolve tenant dari host
  API->>DB: Ambil tenant + menu etalase + QRIS aktif
  API->>API: Validasi item & hitung ulang harga + fee per unit
  API->>DB: Transaksi: orders(WAITING_PAYMENT) + order_items snapshot + history
  API-->>ST: orderNumber, accessToken, subtotal, jastipTotal, grandTotal, QRIS snapshot
  ST->>C: Arahkan ke /order/[accessToken]
```

- Harga dihitung server dari `menus.price`; fee dari
  `tenants.jastip_fee_per_item`. Client tidak bisa mengirim harga.
- Tolak `409`/`400` bila QRIS aktif tidak ada, item tidak tersedia, atau item
  bukan milik etalase tenant.
- `orders.qris_account_id` menyimpan snapshot QRIS yang dipakai.

### 5.2 Verifikasi pembayaran + receipt PNG + resi

```mermaid
sequenceDiagram
  participant A as Admin Jastiper
  participant API as Backend
  participant DB as PostgreSQL
  participant FS as Storage
  A->>API: POST /api/admin/orders/:id/payments/:pid/verify
  API->>DB: Cek order WAITING_PAYMENT + payment SUBMITTED
  API->>API: Generate receipt_number + resi_number + tracking token
  API->>API: Render template receipt HTML → PNG (server-side)
  API->>FS: Simpan file PNG receipt (private)
  API->>DB: Transaksi: payment VERIFIED, order PAYMENT_VERIFIED, receipt, resi, history
  API-->>A: receipt + resi + status baru
```

- Semua perubahan + receipt + resi dalam satu transaksi. Jika render/simpan file
  gagal, transaksi dibatalkan (error `500`), order tetap `WAITING_PAYMENT`.
- Bila payment sudah `VERIFIED` / order bukan `WAITING_PAYMENT` → `409`.
- Reject: payment `REJECTED` + alasan wajib; order tetap `WAITING_PAYMENT`.
- Generator receipt: template HTML (`apps/backend/src/lib/receipt-template.ts`)
  dirender server-side menjadi PNG murni (encoder PNG + bitmap font internal,
  tanpa browser) agar deterministik dan tidak butuh Chromium di Render.

### 5.3 Assign / self / klaim pool

- **Self** (`POST /api/admin/orders/:id/start`): order `READY_TO_PROCESS`, tidak
  ada assignment aktif; buat assignment `SELF` (assignee admin), status
  `IN_PROCESS`, isi `processing_started_at`.
- **Assign manual** (`POST /api/admin/orders/:id/assign`): `allow_manual_assign =
  true`; target membership `RE_JASTIPER` `ACTIVE` tenant; lepas assignment aktif
  lama (`RELEASED`) lalu buat `MANUAL_ASSIGN`; order tetap `READY_TO_PROCESS`.
- **Pool** (`POST /api/rejastiper/pool/:orderId/claim`): `allow_pool_claim = true`,
  order `READY_TO_PROCESS`, belum ada assignment aktif; buat `POOL_CLAIM` atomik.
  Kalah cepat → `409 ORDER_ALREADY_CLAIMED`. Pool list menyembunyikan nama/HP
  customer.
- **Start Re-Jastiper**: hanya assignee aktif; `READY_TO_PROCESS → IN_PROCESS`.
- **Complete**: hanya Admin, dari `PURCHASE_PROOF_UPLOADED`, minimal satu bukti;
  assignment aktif → `COMPLETED`.
- **Fail**: hanya Admin, alasan wajib, dari status non-terminal; assignment aktif →
  `RELEASED`.
- Setiap transisi menulis `order_status_history`.

### 5.4 Bukti pembelian + tracking

1. Pelaksana (assignee aktif) unggah file saat `IN_PROCESS` (mengubah ke
   `PURCHASE_PROOF_UPLOADED`) atau `PURCHASE_PROOF_UPLOADED` (tambahan).
2. File disimpan privat; `proof_of_purchase` mencatat metadata + uploader.
3. Customer tracking:
   - `POST /api/storefront/tracking/verify` dengan `resiNumber`/`trackingToken` +
     `phone`; HP dinormalisasi `+62`; verifikasi tanpa OTP; rate limit; sukses →
     tracking JWT 30 menit.
   - `GET /api/storefront/tracking/order` (tracking/customer token) mengembalikan
     status, timeline, receipt (signed URL/file), resi, bukti pembelian milik order
     itu saja + flag peringatan privasi.
   - Link unik: `https://<slug>.<PLATFORM_BASE_DOMAIN>/track/<rawTrackingToken>`
     (raw token dari verify; halaman tetap meminta nomor HP).

---

## 6. Storage File

| File | Lokasi (local / Cloudflare R2) | Akses |
|---|---|---|
| Logo tenant, gambar menu, QRIS | Local: `uploads/public/<prefix>/<random>.<ext>` → `/files/public/...`. R2: key `public/<prefix>/<random>.<ext>` → `${S3_PUBLIC_BASE_URL}/public/...` | Publik |
| Bukti bayar, bukti pembelian, receipt PNG | Key `private/<prefix>/<random>.<ext>` di disk lokal (`UPLOAD_DIR`) atau bucket R2 | Privat; via signed URL (HMAC lokal atau presigned GET R2, default 15 menit) atau endpoint ber-otorisasi (stream dari storage) |

Aturan:

- Batas 5 MB per file (`413` bila lebih).
- Validasi MIME + magic bytes: JPEG/PNG/WebP (+ PDF untuk bukti bayar/pembelian);
  QRIS hanya JPEG/PNG/WebP.
- Nama file acak (`crypto.randomBytes`), bukan nama asli.
- Driver dipilih lewat `STORAGE_DRIVER=local|s3` (alias `r2` = `s3`). Driver
  S3-compatible memakai `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`
  dengan path-style (kompatibel Cloudflare R2), `S3_REGION=auto`.
- Signed URL: lokal memakai HMAC-SHA256 `storedPath + exp` dengan `JWT_SECRET`;
  S3/R2 memakai presigned GET URL. Berlaku 15 menit.
- Config S3/R2 divalidasi saat startup (`assertStorageConfig`) supaya env yang
  kurang gagal cepat; objek publik butuh `S3_PUBLIC_BASE_URL` (custom domain/CDN
  bucket R2). Contoh env ada di `apps/backend/env.sample` (tanpa kredensial asli).
- `/health` mengembalikan `storage: local|s3` untuk memudahkan verifikasi deploy.

---

## 7. Konfigurasi Environment

Backend:

| Env | Wajib | Keterangan |
|---|---|---|
| `DATABASE_URL` | ya | PostgreSQL (Neon). Harness memakai SQLite temp. |
| `JWT_SECRET` | produksi | Tanpa fallback di produksi; dev boleh default. |
| `CORS_ORIGIN` | disarankan | Daftar origin dipisah koma; wildcard subdomain platform diizinkan bila cocok `*.PLATFORM_BASE_DOMAIN`. |
| `PLATFORM_BASE_DOMAIN` | ya | Default `localhost` (dev). Dipakai resolusi subdomain + slug + domain baru. |
| `PORT` | tidak | Default 8080. |
| `UPLOAD_DIR` | tidak | Default `apps/backend/uploads` (hanya `STORAGE_DRIVER=local`). |
| `NODE_ENV` | tidak | `production` mengaktifkan aturan JWT_SECRET & menonaktifkan `?tenant=`. |
| `STORAGE_DRIVER` | tidak | `local` (default) atau `s3`/`r2` (Cloudflare R2 / S3-compatible). |
| `S3_ENDPOINT` | saat s3 | Contoh R2: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`. |
| `S3_REGION` | tidak | Default `auto` (R2). |
| `S3_BUCKET` | saat s3 | Nama bucket. |
| `S3_ACCESS_KEY_ID` / `S3_SECRET_ACCESS_KEY` | saat s3 | Kredensial API token R2/S3. Jangan commit. |
| `S3_PUBLIC_BASE_URL` | saat s3 | Basis URL publik bucket/CDN untuk objek `public/...`. |
| `S3_FORCE_PATH_STYLE` | tidak | Default `true` (kompatibel R2). |

Frontend:

| Env | Keterangan |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL backend (default `http://localhost:8080`). |
| `NEXT_PUBLIC_BASE_DOMAIN` | Domain platform untuk tampilan/informasi (default `localhost`). |

---

## 8. Rencana Harness Baru (`scripts/harness`)

Harness lama memeriksa kontrak POS resto; ditulis ulang untuk kontrak baru:

| Layer | Isi baru |
|---|---|
| `build` | `tsc` shared-types, auth, api-client; `tsc --noEmit` backend; `next build` dashboard + storefront. |
| `links` | Semua link internal + matcher middleware dashboard/storefront harus cocok dengan route manifest hasil build. Route baru mengikuti `docs/PAGES.md`; route POS lama tidak diakui. |
| `web` | Boot kedua Next app; semua route hasil build (termasuk dynamic disampel `harness-id`) harus merespons bukan 404/5xx; target link statis tidak 404. |
| `api` | SQLite temp dari schema PostgreSQL + seed baru. Assertion: login staff & pilih tenant, refresh token, RBAC per role (Super Admin vs Admin vs Re-Jastiper), resolusi host tenant + tenant nonaktif → 404, isolasi lintas tenant → 404, create tenant menyertai domain platform, storefront context/katalog memisahkan harga & fee, checkout menghitung ulang total + snapshot QRIS, upload bukti bayar, verify payment atomik menghasilkan receipt PNG valid + resi + tracking, reject payment, tracking via resi+HP (salah HP gagal, rate limit 429), self-assign/flow complete, assign manual Re-Jastiper, klaim pool dua Re-Jastiper (satu 201, satu 409), unggah bukti pembelian, customer auth per tenant, Super Admin monitoring read-only, `passwordHash` tidak bocor. |
| `design` | Sampai designer menyusun desain baru: cek file wajib ada (minimal `docs/SYSTEM_DESIGN.md`), pastikan `.css` token ada pada app yang ada, dan tidak memeriksa dokumen/mockup konsep lama. Bila `DESIGN.md`/mockup baru muncul, tambahkan cek versi/kontras sesuai keputusan designer. |

Prinsip harness: deterministik, offline (localhost), DB baru tiap run, memakai
salinan SQLite tanpa fitur PostgreSQL-only (`mode: insensitive`, raw SQL).

---

## 9. Asumsi & Risiko yang Perlu Keputusan Bos

| ID | Isi | Status / rekomendasi |
|---|---|---|
| SD-01 | **DIPUTUSKAN BOS**: receipt PNG memakai renderer internal tanpa browser. | Dipertahankan; tidak ada dependency Chromium/Playwright. |
| SD-02 | **DIPUTUSKAN BOS**: storage produksi Cloudflare R2 (S3-compatible) + signed URL; lokal untuk dev. | Driver `s3/r2` diimplementasikan di `lib/upload.ts` dengan AWS SDK v3 + presigner; env contoh `apps/backend/env.sample`; kredensial asli diisi saat deploy (belum ada). |
| SD-03 | **DIPUTUSKAN BOS**: tambahkan migration SQL Postgres partial unique index + CHECK. | File migrasi ada di `prisma/migrations/20261230120000_platform_jastip_init` dan `...120100_postgres_partial_indexes_checks`; BELUM dijalankan ke DB produksi (butuh izin Bos). Harness SQLite tetap memakai aturan transaksi aplikasi. |
| SD-04 | **DIPUTUSKAN BOS**: kolom JSON memakai `jsonb`. | Prisma `Json` di schema → baseline migration membuat kolom `JSONB`; harness SQLite mentransformasi `Json`→`String`; helper `lib/json.ts` menyamakan perilaku API. |
| SD-05 | Rate limit tracking in-memory per proses (hilang saat restart, tidak multi-instance). | Cukup MVP single instance; bila multi-instance perlu Redis/upstash. |
| SD-06 | Custom domain endpoint dibalas `501` dan UI menandai belum aktif sesuai PRD. | Tidak ada klaim custom domain berfungsi. |
| SD-07 | `PLATFORM_BASE_DOMAIN` dev = `localhost` → storefront `demo.localhost:4001`, backoffice `admin.localhost:3000`; host dev butuh `/etc/hosts` atau `*.localhost` resolver. | Alternatif dev tanpa DNS: `?tenant=demo` (non-production) atau header `X-Tenant-Host`. |
| SD-08 | Seed demo memakai kredensial `superadmin@jastip.test`, `admin@demo.com`, `rejastiper@demo.com` / `password123`. | Ganti sebelum produksi; hanya untuk demo/harness. |
| SD-09 | Notifikasi email/WA, OTP, refund, auto-expiry tidak ada di MVP sesuai PRD. | Di luar scope. |
| SD-10 | `settlement_accounts` hanya tabel; tidak ada endpoint/UI generate QRIS. | Sesuai keputusan 10. |
