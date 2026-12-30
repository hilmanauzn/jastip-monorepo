# TEST CASES — Jastip Monorepo (Kontrak PRD-01..08)
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Test case ini dibuat untuk konsep lama multi-tenant POS resto dan tidak berlaku.
> Test case final konsep baru disusun setelah PRD baru disetujui.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Status**: Draft gelombang 1 — siap dieksekusi setelah arahan Bos  
**Version**: 1.0  
**Last Updated**: 2026-12-30  
**Owner**: pm / QA  
**Sources of truth**: `PRD-01..08`, `AGENTS.md`, `DESIGN.md` v2.1, `WORK_PLAN.md`

---

## 1. Konvensi dan Cara Pakai

- **ID**: `<DOMAIN>-<NN>`; domain: `AUTH`, `TNT`, `USR`, `REST`, `MENU`, `RULE`, `ORD`, `CUST`, `ANA`, `POS`, `SET`, `UI-*`, `XC`.
- **Prioritas**: `P0` = blocker/kontrak keamanan atau alur utama; `P1` = fitur PRD wajib; `P2` = kualitas/edge/UX tambahan.
- **Prasyarat umum** (kecuali disebut lain): backend berjalan dengan seed demo (`demo`, `admin@demo.com` / `password123`, 19 restoran `rest1..rest19`, 279 menu `m1..m279`, 1 global rule `PER_MULTIPLE` multiple 6 fee 15000) atau DB harness SQLite yang di-seed dengan seed yang sama; frontend memakai `NEXT_PUBLIC_API_URL` yang benar.
- **Data uji harness** (jika memakai `pnpm harness --only=api`): tenant `harness-a`/`harness-b`, user `admin-a@harness.test`, `staff-a@harness.test`, `admin-b@harness.test` (password `harness123`).
- **Eksekusi**: API diuji via HTTP/harness API; UI diuji di browser (dashboard/POS) atau cek harness links/web; design diuji via `pnpm harness --only=design`. Jangan menjalankan harness bersamaan dengan dev server yang memakai Prisma client hasil generate.
- **Status verifikasi** dicatat di laporan QA (`lulus` / `gagal` / `belum diuji` / `terblokir`) dengan bukti perintah/output/`file:line`; file ini menjaga kontrak test case tetap stabil.
- **Batas peran**: PM/QA menyusun test case dan melaporkan temuan; tidak mengubah `apps/**`, `packages/**`, `scripts/harness/**`, atau dokumen design.
- **Catatan keamanan**: jangan menempel token/secret asli di laporan; gunakan nilai uji.

---

## 2. Cakupan Gelombang 1

Cakupan: seluruh domain **PRD-01..08** + **cross-cutting** (build, links, web, API harness, design, seed, RBAC, tenant scoping, error contract, dokumen). Test case UI mencakup halaman dashboard/POS yang menjadi target PRD. Fitur yang PRD tandai v2/opsional (offline penuh/service worker, pending queue, POS history/settings bila ditunda Bos) dicatat terpisah dan tidak dihitung blocker gelombang ini.

| PRD | Domain | Jumlah TC | Fokus prioritas |
|---|---|---|---|
| PRD-01 | Auth & RBAC | 16 | Login/refresh/me/logout/register, RBAC per action, tenant scoping, JWT, no passwordHash |
| PRD-02 | Tenant & User | 17 | CRUD tenant/user, stats, filter, role, route `/tenants*`, guard |
| PRD-03 | Restaurant & Menu | 16 | CRUD, ID create, override, bulk, kategori, validasi, UI |
| PRD-04 | Jastip Rules | 18 | Global/tenant rule, 4 tipe hitung, appliesTo, min/max, override priority, tax, UI |
| PRD-05 | Orders & Customers | 22 | Preview, create, status/payment, cancel, breakdown, customer CRUD, UI |
| PRD-06 | Analytics | 11 | Sales/top-items/by-category/revenue-by-restaurant, filter, UI tab/export |
| PRD-07 | POS | 14 | Resolusi tenant, guard, katalog, cart, preview, submit, persistensi, receipt, komponen |
| PRD-08 | Settings | 9 | GET/PATCH guard, JSON valid, 7 tab, unsaved warning, field sensitif |
| Cross-cutting | XC | 15 | Build, links, web, API harness, design, seed, ID, RBAC/error, dokumen |
| **Total** | | **138** | |

---

## 3. Test Case per Domain

### 3.1 PRD-01 — Auth & RBAC

| ID | Domain/PRD | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| AUTH-01 | PRD-01 Auth | Seed demo | `POST /api/auth/login` dengan `admin@demo.com` / `password123` | 200; mengembalikan access + refresh (cookie httpOnly dan/atau body sesuai kontrak); user role `SUPER_ADMIN`, tenantSlug `demo`; tidak ada `passwordHash` | P0 |
| AUTH-02 | PRD-01 Auth | Seed demo | Login dengan password salah atau email tidak terdaftar | 401; tidak ada token; pesan error generik tanpa membocorkan detail akun | P0 |
| AUTH-03 | PRD-01 Auth | Backend hidup | Login dengan body tidak lengkap/email invalid | 400 validasi; tidak crash | P1 |
| AUTH-04 | PRD-01 Auth | Seed demo | Login valid lalu `POST /api/auth/refresh` dengan refresh token/cookie; ulangi dengan refresh invalid | Refresh valid → 200 access baru; refresh invalid/expired → 401 | P0 |
| AUTH-05 | PRD-01 Auth | Token access valid | `GET /api/auth/me` dengan Bearer token; ulangi tanpa token | Dengan token → 200 profil user + tenant, tanpa `passwordHash`; tanpa token/invalid → 401 | P0 |
| AUTH-06 | PRD-01 Auth | Token access valid | `POST /api/auth/logout` dengan token; lalu akses endpoint terproteksi tanpa token | Logout sukses dan cookie auth dibersihkan; request tanpa token → 401 | P1 |
| AUTH-07 | PRD-01 Auth | Token SUPER_ADMIN | `POST /api/auth/register` buat user valid; ulangi sebagai ADMIN_TENANT, STAFF, dan anonim | SUPER_ADMIN → 201/200 user dibuat (tanpa `passwordHash`); role lain → 403; anonim → 401 | P1 |
| AUTH-08 | PRD-01 Auth | Backend hidup | Coba password < 6 karakter pada register/create user | 400 validasi; user tidak dibuat | P1 |
| AUTH-09 | PRD-01 Auth | Backend hidup | Tanpa token, panggil sampel endpoint terproteksi: tenants, users, restaurants, menu, orders, customers, jastip-rules, settings, analytics | Semua 401/403; tidak ada 500/crash/stack trace; tidak ada data bocor | P0 |
| AUTH-10 | PRD-01 Auth | Login STAFF | STAFF mengakses GET menu/restaurant/order/customer/analytics, `POST /api/orders/preview`, `POST /api/orders`, `PATCH /api/orders/:id/status`, `POST /api/customers` | Semua operasi yang diizinkan permission map berhasil; STAFF tidak 403 untuk read + order/customer create + order update | P0 |
| AUTH-11 | PRD-01 Auth | Login STAFF | STAFF mencoba mutasi menu, restaurant, order delete, customer update/delete, settings, jastip rules, users | Semua 403; tidak ada perubahan data | P0 |
| AUTH-12 | PRD-01 Auth | Login ADMIN_TENANT | ADMIN_TENANT mengakses CRUD tenants dan PATCH global rule; CRUD user/restaurant/menu/order/customer own tenant | Tenants/global rule → 403; resource own tenant sesuai izin berhasil | P0 |
| AUTH-13 | PRD-01 Auth | Dua tenant (demo + harness-a/b) dan login non-SUPER_ADMIN | Access resource ID milik tenant lain pada GET/PATCH/DELETE (user, restaurant, menu, order, customer, settings, rules) | 404 untuk semua akses lintas tenant; tidak ada 403/500; data tenant lain tidak berubah | P0 |
| AUTH-14 | PRD-01 Auth | Login non-SUPER_ADMIN | Kirim `tenantId` tenant lain di query/body pada list/create/update; ulangi sebagai SUPER_ADMIN | Non-SUPER_ADMIN tetap memakai tenant dari JWT (body/query diabaikan); SUPER_ADMIN boleh memilih `tenantId` | P0 |
| AUTH-15 | PRD-01 Auth | Backend + env | Decode JWT access/refresh: cek `exp - iat`; jalankan backend `NODE_ENV=production` tanpa `JWT_SECRET` | Access 15 menit, refresh 7 hari; produksi tanpa `JWT_SECRET` gagal start/jelas error (tanpa fallback hardcoded) | P1 |
| AUTH-16 | PRD-01 Auth | Login semua role; ada data user | Cek response login, `/me`, list/detail/create/update user | Field `passwordHash` tidak pernah muncul di response mana pun | P0 |

### 3.2 PRD-02 — Tenant & User Management

| ID | Domain/PRD | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| TNT-01 | PRD-02 Tenant | Login SUPER_ADMIN; ada >1 tenant | `GET /api/tenants?page=1&limit=20` | 200; list paginated + metadata; tiap tenant punya stats (`totalRestaurants`, `activeRestaurants`, `totalMenuItems`, `totalUsers`, `totalOrders`, `totalRevenue`, `totalJastipFee`, `ordersToday`, `revenueToday`) | P0 |
| TNT-02 | PRD-02 Tenant | Beberapa tenant aktif/nonaktif | `GET /api/tenants?search=...&isActive=true/false` | Filter search (name/slug) dan `isActive` bekerja; hasil sesuai; pagination konsisten | P1 |
| TNT-03 | PRD-02 Tenant | Login SUPER_ADMIN | `POST /api/tenants` data valid; ulangi dengan slug duplikat; ulangi body invalid | Valid → 201 dengan id; slug duplikat → 409; invalid → 400; tidak ada data setengah jadi | P0 |
| TNT-04 | PRD-02 Tenant | Ada tenant | `GET /api/tenants/:id` dan `GET /api/tenants/:id/stats` | 200 detail + stats sesuai PRD; id tidak ada → 404 | P0 |
| TNT-05 | PRD-02 Tenant | Ada tenant | `PATCH /api/tenants/:id` ubah nama/domain/logo/status; `DELETE /api/tenants/:id` lalu list/detail | Update tersimpan; DELETE adalah soft delete (`isActive=false`), bukan hapus fisik; data hilang dari filter aktif | P0 |
| TNT-06 | PRD-02 Tenant | Login ADMIN_TENANT/STAFF | Akses endpoint `/api/tenants*` | 403 untuk non-SUPER_ADMIN; anonim 401 | P0 |
| USR-01 | PRD-02 User | Login SUPER_ADMIN/ADMIN_TENANT; beberapa user | `GET /api/users` dengan `page/limit/search/role/tenantId`; ulangi sebagai ADMIN_TENANT dengan `tenantId` tenant lain | Paginated + filter bekerja; ADMIN_TENANT hanya melihat user tenant sendiri meski mengirim `tenantId` lain; SUPER_ADMIN bisa filter lintas tenant | P0 |
| USR-02 | PRD-02 User | Login SUPER_ADMIN/ADMIN_TENANT | `POST /api/users` valid; email duplikat; password < 6; ADMIN_TENANT mencoba role SUPER_ADMIN | Valid → 201 user tanpa `passwordHash`; duplikat → 409; password pendek → 400; ADMIN_TENANT tidak bisa membuat SUPER_ADMIN (ditolak 400/403) | P0 |
| USR-03 | PRD-02 User | Ada user non-aktif/aktif | `PATCH /api/users/:id` ubah nama/role/password; `DELETE /api/users/:id`; lihat list/detail | Update tersimpan; DELETE soft delete (`isActive=false`); response tanpa `passwordHash`; user tidak bisa login setelah non-aktif (jika kontrak menonaktifkan akses) | P0 |
| USR-04 | PRD-02 User | Login ADMIN_TENANT tenant A; ada user tenant B | Akses/update/delete user tenant B via id | 404 untuk semua akses lintas tenant; data tenant B tidak berubah | P0 |
| USR-05 | PRD-02 User | Login ADMIN_TENANT | `GET /api/users/:id` detail user own tenant; `POST/PATCH` user own tenant | Detail 200; mutasi sesuai izin; tidak bisa memindahkan user ke tenant lain lewat body | P0 |
| USR-06 | PRD-02 User | Login SUPER_ADMIN | `POST/PATCH` user untuk tenant mana pun dengan `tenantId` valid; tenantId tidak ada → 400/404 | User dibuat/diubah di tenant yang dipilih; tenant invalid ditolak jelas; response tanpa `passwordHash` | P1 |
| UI-TNT-01 | PRD-02 UI | Login SUPER_ADMIN; backend hidup | Buka `/tenants` | Halaman list tenant tampil dengan kolom Name, Slug, Domain, Status, Restaurants, Users, Orders (30d), Revenue (30d), Created, Actions; search/status filter/pagination berfungsi; tidak 404 | P0 |
| UI-TNT-02 | PRD-02 UI | Login SUPER_ADMIN | Klik Create Tenant, isi form valid; submit; ulangi slug duplikat | Redirect ke detail/list dengan tenant baru; error 409 tampil jelas; validasi field wajib tampil | P1 |
| UI-TNT-03 | PRD-02 UI | Ada tenant | Buka `/tenants/:id`; lihat stats, tab Restaurants/Users/Rules/Settings; klik Activate/Deactivate | Detail + stats tampil; tab tersedia; toggle status memanggil PATCH dan memperbarui UI; error state jelas | P1 |
| UI-TNT-04 | PRD-02 UI | Login SUPER_ADMIN/ADMIN_TENANT | Buka `/tenants/:id/users`, create/edit/detail user; cek dropdown role | List user + create/edit/detail berfungsi; dropdown role hanya ADMIN_TENANT/STAFF; password min 6; tidak ada link 404 | P0 |
| UI-TNT-05 | PRD-02 UI | Login non-SUPER_ADMIN | Akses `/tenants` dan subroute langsung | Diarahkan/ditolak (tidak menampilkan data tenant global); tidak ada panggilan API 403 yang membocorkan data | P0 |

### 3.3 PRD-03 — Restaurant & Menu

| ID | Domain/PRD | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| REST-01 | PRD-03 Restaurant | Login role valid; seed rest1..rest19 | `GET /api/restaurants?page/limit/search/isActive` | 200 paginated; filter search/isActive bekerja; hanya restoran tenant yang benar; field `jastipOverride` ada bila relevan | P0 |
| REST-02 | PRD-03 Restaurant | Login ADMIN_TENANT/SUPER_ADMIN | `POST /api/restaurants` tanpa `id`; ulangi dengan id eksplisit unik; ulangi id duplikat; validasi field invalid | Tanpa id berhasil (id unik dihasilkan atau aturan schema terpenuhi); id eksplisit tersimpan; duplikat 409; invalid 400 | P0 |
| REST-03 | PRD-03 Restaurant | Ada restaurant | `GET /api/restaurants/:id` (dengan menu aktif), `PATCH`, `DELETE`; akses id tenant lain | Detail + menu aktif 200; update tersimpan; DELETE soft delete (`isActive=false`); lintas tenant 404 | P0 |
| REST-04 | PRD-03 Restaurant | Login ADMIN_TENANT/SUPER_ADMIN | `POST /api/restaurants/:id/jastip-override` set fee; GET detail; `DELETE` override; ulangi sebagai STAFF | Override tersimpan dan terlihat di GET (`jastipOverride`); DELETE menghapus override; STAFF 403; invalid fee 400 | P0 |
| REST-05 | PRD-03 Restaurant | Seed + user tenant lain | Akses detail/update/override restaurant tenant lain | 404 di semua endpoint; data tenant lain tidak berubah | P0 |
| MENU-01 | PRD-03 Menu | Seed m1..m279 | `GET /api/menu` dengan `page/limit/search/category/restaurantId/isAvailable` | Paginated; semua filter bekerja; search mencakup name/description/category; hanya menu tenant yang benar | P0 |
| MENU-02 | PRD-03 Menu | Seed + MenuCategory | `GET /api/menu/categories` | Mengembalikan daftar kategori unik dari MenuCategory dan MenuItem; tidak duplikat; tenant-scoped | P1 |
| MENU-03 | PRD-03 Menu | Login ADMIN_TENANT/SUPER_ADMIN | `POST /api/menu` tanpa `id`; dengan id eksplisit; id duplikat; price negatif/0 atau category kosong; restaurantId tenant lain | Tanpa id berhasil sesuai kontrak ID; id eksplisit tersimpan; duplikat 409; validasi invalid 400; restaurant lintas tenant 404 | P0 |
| MENU-04 | PRD-03 Menu | Ada menu item | `GET /api/menu/:id`, `PATCH`, `DELETE`; akses id tenant lain | Detail 200; update tersimpan; DELETE soft delete (`isAvailable=false`); cross-tenant 404 | P0 |
| MENU-05 | PRD-03 Menu | Login ADMIN_TENANT/SUPER_ADMIN; payload valid | `POST /api/menu/bulk` dengan beberapa item JSON; ulangi payload invalid; cek CSV bila kontrak PRD mendukung | Bulk valid membuat semua item (tanpa id error); invalid ditolak 400 tanpa data korup; import CSV/JSON sesuai PRD-03 §4.3 | P1 |
| MENU-06 | PRD-03 Menu | Login STAFF vs ADMIN_TENANT | STAFF GET menu/restaurant; STAFF POST/PATCH/DELETE menu/restaurant | Read berhasil; mutasi STAFF 403; mutasi ADMIN_TENANT/SUPER_ADMIN berhasil | P0 |
| MENU-07 | PRD-03 Menu | DB dengan menu tenant lain | ADMIN_TENANT mengirim `restaurantId` tenant lain pada create/update menu | Ditolak 404/400; menu tidak dibuat di tenant lain | P0 |
| UI-REST-01 | PRD-03 UI | Login ADMIN_TENANT/SUPER_ADMIN | Buka `/dashboard/restaurants`, `/dashboard/restaurants/new`, detail; coba override | List/form/detail tampil; filter status; create/edit berhasil; modal override set/clear; error 400/409 tampil; link valid | P1 |
| UI-MENU-01 | PRD-03 UI | Login ADMIN_TENANT/SUPER_ADMIN; seed menu | Buka `/dashboard/menu`; pakai search, filter restoran/kategori/availability, ubah harga/availability/includeJastip inline; coba bulk import | List menu per kategori/search/filter berfungsi; inline edit tersimpan; bulk import menampilkan hasil/error; empty state jujur | P1 |
| UI-MENU-02 | PRD-03 UI | Login ADMIN_TENANT/SUPER_ADMIN | Buka `/dashboard/menu/new` dan detail/edit; submit form invalid lalu valid | Field sesuai PRD; validasi price positif/kategori/restaurant tampil; submit valid tersimpan dan navigasi ke detail/list; tidak ada link 404 | P1 |
| UI-MENU-03 | PRD-03 UI | Login STAFF | Buka halaman menu/restaurant; coba tombol mutasi bila ada | Halaman read berfungsi; aksi mutasi tidak tersedia/ditolak 403 jelas; tidak crash | P1 |

### 3.4 PRD-04 — Jastip Rules Engine

| ID | Domain/PRD | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| RULE-01 | PRD-04 Rules | Login semua role; ada global rule | `GET /api/jastip-rules/global` untuk SUPER_ADMIN, ADMIN_TENANT, STAFF, anonim | Role authenticated mendapat rule aktif (200); anonim 401; field type/multiple/fee/appliesTo/minOrderQty/maxFee/isActive sesuai seed | P0 |
| RULE-02 | PRD-04 Rules | Login SUPER_ADMIN | `PATCH /api/jastip-rules/global` ubah fee/multiple/type; ulangi sebagai ADMIN_TENANT/STAFF/anonim; body invalid | SUPER_ADMIN 200 tersimpan; non-super 403; anonim 401; invalid 400; GET berikutnya mencerminkan perubahan | P0 |
| RULE-03 | PRD-04 Rules | Tenant belum punya tenant rule | `GET /api/jastip-rules/tenant` sebagai ADMIN_TENANT/SUPER_ADMIN; ulangi STAFF/anonim | ADMIN_TENANT/SUPER_ADMIN mendapat rule tenant atau fallback global; STAFF 403; anonim 401 | P0 |
| RULE-04 | PRD-04 Rules | Login ADMIN_TENANT | `PATCH /api/jastip-rules/tenant` custom (`useGlobalRule=false`) lalu inherit (`true`); coba tenantId tenant lain; ulangi STAFF | Custom tersimpan dan GET mengembalikannya; inherit kembali ke global; body tenantId diabaikan untuk non-SUPER_ADMIN; STAFF 403; invalid 400 | P0 |
| RULE-05 | PRD-04 Rules | Global rule custom `PER_UNIT` fee 5000 | Preview order 1 restoran dengan 3 item `includeJastip=true` qty 1 | `jastipFeeTotal = 3 * 5000 = 15000`; breakdown restaurant sesuai | P1 |
| RULE-06 | PRD-04 Rules | Global/tenant rule `PER_MULTIPLE` multiple 6 fee 15000 (seed) | Preview order: qty includeJastip 1, 6, 7, 12; cek contoh seed subtotal 20000 + ongkir 5000 | Qty 1 → 15000; qty 6 → 15000; qty 7 → 30000; qty 12 → 30000; contoh seed total = 20000 + 15000 + 5000 = 40000 | P0 |
| RULE-07 | PRD-04 Rules | Rule `PER_ORDER` fee 20000 | Preview order dua restoran berbeda masing-masing punya item | Fee dihitung flat per restoran yang memenuhi syarat; total = jumlah fee restoran | P1 |
| RULE-08 | PRD-04 Rules | Rule `TIERED` dengan tier {minQty:1,maxQty:5,fee:5000}, {minQty:6,maxQty:null,fee:15000} | Preview qty 3 dan qty 7 | Qty 3 → sesuai jumlah tier yang berlaku (5000); qty 7 → 15000; tidak dobel hitung; tier tersimpan/terbaca via GET rule | P1 |
| RULE-09 | PRD-04 Rules | Rule `appliesTo=INCLUDE_JASTIP`; rule `ALL` | Preview dengan campuran item includeJastip true/false | `INCLUDE_JASTIP` hanya menghitung qty item `includeJastip=true`; `ALL` menghitung semua item | P0 |
| RULE-10 | PRD-04 Rules | Rule dengan `minOrderQty=3`; rule dengan `maxFee=20000` | Preview qty 2; preview qty banyak yang fee-nya > 20000 | Qty < min → jastip fee 0 (atau tidak berlaku sesuai kontrak); fee di atas max dibatasi `maxFee` | P1 |
| RULE-11 | PRD-04 Rules | Siapkan menu special fee, restaurant override, tenant rule custom, global rule berbeda | Preview order memakai masing-masing prioritas lalu kombinasikan | Prioritas: `MenuItem.jastipFeeSpecial` > restaurant override > tenant rule > global rule; nilai final yang dipakai benar | P0 |
| RULE-12 | PRD-04 Rules | Restaurant `taxService=10`, `taxCharge=5`, subtotal 100000 | Preview order | `taxServiceAmount = round(100000*10/100)=10000`; `taxChargeAmount=5000`; grand total = subtotal + jastip + taxService + taxCharge + ongkir | P1 |
| RULE-13 | PRD-04 Rules | Order dua restoran | Preview/create order campuran item dari dua restoran | Perhitungan fee/tax dilakukan per restoran (grouping), lalu dijumlah; `restaurantFees` berisi satu entri per restoran | P1 |
| UI-RULE-01 | PRD-04 UI | Login SUPER_ADMIN | Buka halaman global rules; ubah type/fee/multiple/appliesTo/min/max/tier; pakai preview calculator | Halaman hanya untuk SUPER_ADMIN; form menyimpan via PATCH; preview menampilkan fee sesuai input; validasi invalid tampil | P1 |
| UI-RULE-02 | PRD-04 UI | Login ADMIN_TENANT | Buka halaman tenant rules; lihat mode inherit (read-only) → klik Customize → edit → simpan → kembali ke global | Effective rule tampil; mode inherit read-only; Customize mengaktifkan form; simpan tersimpan; kembali inherit berfungsi; preview calculator akurat | P1 |
| UI-RULE-03 | PRD-04 UI | Login ADMIN_TENANT | Buka detail restaurant; set/clear override fee | Override tersimpan dan effective fee ditampilkan; tombol clear berfungsi; error API tampil | P1 |
| UI-RULE-04 | PRD-04 UI | Login STAFF/ADMIN_TENANT | Akses halaman global rules / tenant rules langsung; cek navigasi sidebar | STAFF tidak bisa akses rule (redirect/403 jelas); ADMIN_TENANT tidak bisa edit global; tidak ada link 404 | P0 |
| UI-RULE-05 | PRD-04 UI | Login SUPER_ADMIN | Tambah/hapus tier pada form TIERED lalu simpan; preview qty di beberapa bracket | Tier sesuai input tersimpan; validasi min/max masuk akal; preview mengikuti tier | P1 |

### 3.5 PRD-05 — Orders & Customers

| ID | Domain/PRD | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| ORD-01 | PRD-05 Order | Seed demo; rule global PER_MULTIPLE 6/15000 | `POST /api/orders/preview` dengan item subtotal 20000, qty includeJastip <= 6, ongkir 5000 | 200; subtotal 20000; jastipFeeTotal 15000; tax 0; ongkir 5000; grandTotal 40000; restaurantFees lengkap | P0 |
| ORD-02 | PRD-05 Order | Rule + tax + override tersedia | Preview dengan multi-restoran, taxService/taxCharge, includeJastip campuran, jastipOverrides | Semua total sesuai rules engine; breakdown per restoran benar; tidak ada field yang hilang | P1 |
| ORD-03 | PRD-05 Order | Login role valid; item valid | `POST /api/orders` body valid; cek response dan `GET /api/orders/:id` | 201; status awal `DRAFT`; `orderNumber` format `ORD-YYYYMMDD-XXXX` unik; items + restaurantFees tersimpan; total = preview | P0 |
| ORD-04 | PRD-05 Order | Ada customer; item manual dan menu | Create order dengan `customerId`/`customerName`, `isManual=true`, notes, destination, ongkir, jastipOverrides | Order tersimpan dengan data tersebut; customerName terisi; item manual tidak butuh menuItemId; total sesuai | P1 |
| ORD-05 | PRD-05 Order | Ada beberapa order | `GET /api/orders` dengan `page/limit/status/payment/dateFrom/dateTo/search customer` | Paginated + filter bekerja; hanya order tenant yang benar; urutan/limit konsisten | P0 |
| ORD-06 | PRD-05 Order | Ada order | `GET /api/orders/:id`; akses order tenant lain via id | Detail 200 berisi items, restaurantFees, customer, totals; lintas tenant 404 | P0 |
| ORD-07 | PRD-05 Order | Order `DRAFT` | Update status berurutan `CONFIRMED` → `PREPARING` → `READY` → `DELIVERED` | Tiap transisi valid berhasil (200) dan status tersimpan; `updatedAt` berubah | P0 |
| ORD-08 | PRD-05 Order | Order `DRAFT`/`DELIVERED`/`CANCELLED` | Coba transisi tidak valid: `DRAFT → READY`, `DELIVERED → PREPARING`, apa pun setelah `CANCELLED` | Ditolak 400/409; status tidak berubah; tidak crash | P0 |
| ORD-09 | PRD-05 Order | Ada order | `PATCH /api/orders/:id/payment` ke `UNPAID/PARTIAL/PAID/REFUNDED`; ulangi nilai invalid | Nilai valid tersimpan; nilai invalid 400; tidak mengubah total | P1 |
| ORD-10 | PRD-05 Order | Login ADMIN_TENANT/SUPER_ADMIN vs STAFF | `DELETE /api/orders/:id` sebagai ADMIN_TENANT/SUPER_ADMIN; ulangi sebagai STAFF; cek GET order | ADMIN/SUPER: soft cancel → status `CANCELLED`; STAFF 403; order tetap ada dengan status `CANCELLED` | P0 |
| ORD-11 | PRD-05 Order | Order dibuat dengan ongkir/tax | Hitung ulang dari data order: `grandTotal = subtotal + jastipFeeTotal + taxServiceTotal + taxChargeTotal + ongkir` | Persamaan terpenuhi; nilai persisted sama dengan response create/preview | P0 |
| ORD-12 | PRD-05 Order | Login STAFF | STAFF create/preview order; STAFF update status/payment; STAFF delete order | Create/preview/update status/payment berhasil; delete 403; tidak ada akses tenant lain | P0 |
| ORD-13 | PRD-05 Order | Order milik tenant lain | ADMIN_TENANT mencoba PATCH status/payment/DELETE order tenant lain | 404; data tenant lain tidak berubah | P0 |
| CUST-01 | PRD-05 Customer | Ada beberapa customer | `GET /api/customers` dengan search nama/phone/email + pagination; sebagai SUPER_ADMIN/ADMIN_TENANT | Paginated + search bekerja; hanya customer tenant sendiri; tidak membocorkan data tenant lain | P0 |
| CUST-02 | PRD-05 Customer | Login ADMIN_TENANT/SUPER_ADMIN/STAFF | `POST /api/customers` valid; phone/email duplikat; data invalid | Valid → 201; duplikat → 409; invalid → 400; STAFF boleh create sesuai AGENTS invariant 3 + permission map (lihat catatan kontradiksi PRD-05) | P1 |
| CUST-03 | PRD-05 Customer | Ada customer | `PATCH /api/customers/:id` (ADMIN/SUPER), `DELETE /api/customers/:id` (soft delete); ulangi sebagai STAFF | Update/delete ADMIN/SUPER berhasil; delete menonaktifkan/menandai tanpa menghapus order history; STAFF update/delete 403 | P0 |
| CUST-04 | PRD-05 Customer | Customer punya order | `GET /api/customers/:id` | Detail berisi data customer + riwayat order (sesuai kontrak/PRD); tidak ada `passwordHash`/field sensitif | P1 |
| CUST-05 | PRD-05 Customer | Customer tenant lain | Akses detail/update/delete customer tenant lain | 404 di semua endpoint; data tenant lain tidak berubah | P0 |
| UI-ORD-01 | PRD-05 UI | Login role valid; ada order | Buka `/dashboard/orders`; pakai filter status/payment/tanggal/cari customer; aksi view/status/payment/cancel | List + filter berfungsi; badge status/payment jelas; aksi memanggil API dan memperbarui UI; cancel hanya role berwenang; link valid | P1 |
| UI-ORD-02 | PRD-05 UI | Ada order | Buka `/dashboard/orders/:id`; ubah status/payment; coba print receipt; cancel | Detail menampilkan items, breakdown per restoran, totals, notes/destination/ongkir; aksi bekerja; error 400/403/404 tampil | P1 |
| UI-CUST-01 | PRD-05 UI | Login role valid | Buka `/dashboard/customers`, create/edit/detail; cek riwayat order | List/search/create/edit/detail berfungsi; riwayat order tampil; validasi phone/email; link valid | P1 |
| UI-ORD-03 | PRD-05 UI | Login STAFF | Buka order/customer UI; cek tombol yang tidak diizinkan dan empty state | Aksi terlarang tersembunyi atau ditolak jelas; empty state punya ilustrasi + CTA; tidak crash | P1 |

### 3.6 PRD-06 — Analytics

| ID | Domain/PRD | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| ANA-01 | PRD-06 Analytics | Ada order dalam 30 hari | `GET /api/analytics/sales` default (`period=daily`, range default 30 hari) | 200; shape `{period, data, summary}`; summary berisi `totalOrders`, `totalRevenue`, `totalJastipFee`, `avgOrderValue`; data per tanggal | P0 |
| ANA-02 | PRD-06 Analytics | Ada order di rentang tanggal | `GET /api/analytics/sales` dengan `period=weekly/monthly`, `dateFrom`, `dateTo`, `tenantId` (SUPER_ADMIN) | Agregasi periode dan rentang benar; SUPER_ADMIN bisa filter tenant; non-SUPER_ADMIN tidak bisa lihat tenant lain | P1 |
| ANA-03 | PRD-06 Analytics | Ada order dengan item | `GET /api/analytics/top-items?limit=10&dateFrom=&dateTo=` | 200 list item berurutan sesuai penjualan; field `menuItemId`, `name`, `category`, `quantity`, `orderCount`, `revenue`; limit dihormati; tenant-scoped | P0 |
| ANA-04 | PRD-06 Analytics | Ada order multi kategori | `GET /api/analytics/by-category` | 200 per kategori dengan `category`, `orders` (unique), `items` (qty), `revenue`; total konsisten dengan data order | P1 |
| ANA-05 | PRD-06 Analytics | Login SUPER_ADMIN vs non-SUPER_ADMIN | `GET /api/analytics/revenue-by-restaurant` sebagai SUPER_ADMIN, ADMIN_TENANT, STAFF, anonim | SUPER_ADMIN 200 dengan field `restaurantId`, `restaurantName`, `orders`, `subtotal`, `jastipFee`, `taxService`, `taxCharge`, `total`; non-SUPER_ADMIN 403; anonim 401 | P0 |
| ANA-06 | PRD-06 Analytics | Dua tenant | Non-SUPER_ADMIN panggil semua endpoint analytics dengan `tenantId` tenant lain; SUPER_ADMIN panggil untuk masing-masing | Non-SUPER_ADMIN hanya menerima data tenant sendiri; SUPER_ADMIN mendapat data tenant yang diminta; tidak ada kebocoran | P0 |
| ANA-07 | PRD-06 Analytics | Buat order dengan nilai diketahui | Bandingkan summary/top-items/by-category/revenue-by-restaurant dengan data order aktual | Semua angka agregasi cocok dengan order (tidak termasuk order tenant lain); persentase/total tidak berubah antar request | P1 |
| ANA-08 | PRD-06 Analytics | Backend hidup | Kirim parameter invalid (`period=foo`, tanggal invalid, limit negatif) dan range kosong | Parameter invalid ditangani 400 atau fallback terdokumentasi; range kosong mengembalikan data kosong/0 tanpa crash | P2 |
| UI-ANA-01 | PRD-06 UI | Login role valid; ada data | Buka `/dashboard/analytics`; ganti tab Penjualan/Menu Terlaris/Kategori; ubah preset/rentang tanggal dan periode | Tab dan chart/tabel tampil sesuai endpoint; kontrol tanggal/periode bekerja; empty state jujur; tidak ada link 404 | P1 |
| UI-ANA-02 | PRD-06 UI | Login SUPER_ADMIN | Buka tab Restoran; pilih tenant; klik Export CSV; bandingkan dengan login ADMIN_TENANT | Tab Restoran + tenant selector hanya terlihat untuk SUPER_ADMIN; export CSV berisi data tab aktif; non-SUPER_ADMIN tidak melihat tab Restoran | P1 |
| UI-ANA-03 | PRD-06 UI | Data kosong | Buka analitik untuk rentang tanpa order | Empty state dengan ilustrasi + CTA (bukan angka palsu); tidak error/crash | P2 |

### 3.7 PRD-07 — POS

| ID | Domain/PRD | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| POS-01 | PRD-07 POS | POS berjalan di hostname subdomain (mis. `toko-a.jastip.com`) | Buka POS pada subdomain tenant; periksa localStorage/cookie `tenant_slug` dan request API | Slug tenant diambil dari subdomain; disimpan konsisten; request API membawa tenant yang benar | P0 |
| POS-02 | PRD-07 POS | POS di `localhost`/`127.0.0.1` | Buka POS dengan `localStorage.tenant_slug`/query yang diset; ulangi tanpa nilai | Fallback localhost membaca localStorage/query/default dev sesuai kontrak; tidak crash | P1 |
| POS-03 | PRD-07 POS | Login user tenant A | Buka POS di subdomain tenant B | Terdeteksi mismatch; diarahkan ke subdomain tenant user (atau ditolak jelas); tidak menampilkan data tenant B | P0 |
| POS-04 | PRD-07 POS | Belum login / token invalid | Buka `/` POS; login valid; logout | Tanpa token diarahkan ke `/login`; login sukses masuk POS; logout membersihkan token dan kembali ke login | P0 |
| POS-05 | PRD-07 POS | Login; ada restaurant + menu | Pilih restaurant di selector; cek daftar menu | Restaurant aktif tenant tampil; menu grid terfilter hanya untuk restaurant terpilih; menu non-available tidak tampil | P0 |
| POS-06 | PRD-07 POS | Ada menu dengan harga/gambar/addon/kategori | Tambah menu ke cart, ubah qty +/-, hapus item; lihat subtotal | Item masuk cart dengan qty benar; subtotal dihitung benar; kategori/kelompok tampil; tidak error | P0 |
| POS-07 | PRD-07 POS | Cart berisi item | Biarkan perubahan cart memicu preview; bandingkan dengan `POST /api/orders/preview` | Preview real-time menampilkan subtotal/jastip/ongkir/grand total sesuai API; tidak flicker/error saat update | P0 |
| POS-08 | PRD-07 POS | Cart berisi item | Isi customer name/phone/ongkir/destination/notes; coba submit form invalid | Field tersimpan di state; nama wajib divalidasi; ongkir/destination/notes terkirim ke order; error jelas | P0 |
| POS-09 | PRD-07 POS | Cart + customer valid | Submit order; ulangi dengan API error (mis. jaringan/400) | Sukses: order terbuat, cart kosong, toast sukses, total sesuai preview; gagal: toast error, cart tidak hilang, tidak crash | P0 |
| POS-10 | PRD-07 POS | Cart + restaurant terpilih | Refresh halaman POS | Cart dan restaurant bertahan dari `localStorage` dengan key per tenant (mis. `pos_cart_{tenantSlug}`); tidak bocor antar tenant | P1 |
| POS-11 | PRD-07 POS | Banyak menu/kategori | Gunakan category tabs dan search menu | Kategori bisa dipilih/di-scroll; search memfilter menu sesuai nama/kata kunci; kombinasi filter konsisten dengan restaurant | P1 |
| POS-12 | PRD-07 POS | Ada order siap cetak | Buka receipt print/preview; cetak/simulasikan print | Layout receipt memuat nama toko, item, qty, harga, subtotal, jastip, ongkir, grand total, customer; breakdown jastip tampil sesuai setting/toggle | P1 |
| POS-13 | PRD-07 POS | Ada customer dengan phone | Ketik/cari phone di form customer | Nama customer terisi otomatis bila ditemukan; tidak ditemukan tidak error; data tetap bisa diisi manual | P2 |
| POS-14 | PRD-07 POS | Inspeksi kode POS | Cek struktur `apps/pos/src` untuk komponen yang diekstrak (RestaurantSelector/MenuGrid/CategoryTabs/MenuCard/CartSidebar/CustomerForm/OrderPreview/OrderSummary/POSHeader atau setara) | Halaman utama tidak monolitik tanpa alasan; komponen terpisah dan terpakai; tidak ada link 404; build POS lolos | P2 |

Catatan cakupan PRD-07: POS offline penuh/service worker dan pending order queue adalah v2 menurut PRD, tidak diuji sebagai blocker gelombang ini. Halaman `/pos/history` dan `/pos/settings` opsional sesuai PRD §4 dan menunggu keputusan K3.

### 3.8 PRD-08 — Settings

| ID | Domain/PRD | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| SET-01 | PRD-08 Settings | Login ADMIN_TENANT/SUPER_ADMIN; STAFF; anonim | `GET /api/settings` untuk tiap role | ADMIN_TENANT/SUPER_ADMIN 200 data settings tenant; STAFF 403; anonim 401; tidak membocorkan secret/field tenant lain | P0 |
| SET-02 | PRD-08 Settings | Login ADMIN_TENANT | `PATCH /api/settings` ubah JSON (branding/operational/jastip/pos/notifications/integrations/customFields); GET ulang | 200; perubahan tersimpan dan terbaca; field lain yang tidak diubah tetap ada; tenantId dari body/query tenant lain diabaikan | P0 |
| SET-03 | PRD-08 Settings | Login SUPER_ADMIN | `PATCH /api/settings` untuk tenant tertentu (`tenantId`); ulangi dengan tenantId invalid; ulangi sebagai STAFF | SUPER_ADMIN bisa update tenant yang dipilih; tenant invalid 400/404; STAFF 403; anonim 401 | P0 |
| SET-04 | PRD-08 Settings | Login ADMIN_TENANT | `PATCH /api/settings` body bukan JSON valid/tipe salah; GET settings tenant lain | Invalid → 400 tanpa merusak settings lama; tenant lain 404/tidak bisa diakses | P1 |
| SET-05 | PRD-08 Settings | Ada settings tenant | Cek bentuk data yang dikembalikan setelah update semua section PRD | Struktur JSON sesuai `TenantSettings` (branding, operational, jastip, pos, notifications, integrations, customFields); nilai default/tipe wajar (mis. timezone/currency/pos printerType) | P1 |
| UI-SET-01 | PRD-08 UI | Login ADMIN_TENANT/SUPER_ADMIN | Buka `/dashboard/settings`; cek 7 tab: Branding, Operasional, Jastip, POS, Notifikasi, Integrasi, Custom Fields | Semua tab tampil dengan field sesuai PRD; navigasi tab tidak reload/404; data settings termuat | P1 |
| UI-SET-02 | PRD-08 UI | Login ADMIN_TENANT | Ubah field di beberapa tab; klik Simpan; navigasi saat ada perubahan belum disimpan | Simpan memanggil PATCH dan menampilkan sukses/error; peringatan unsaved changes muncul saat pindah halaman/tab; nilai bertahan setelah reload | P1 |
| UI-SET-03 | PRD-08 UI | Login ADMIN_TENANT | Cek field API key/server key/password; cek akses STAFF ke `/dashboard/settings` | Field sensitif memakai input password/tidak ditampilkan plaintext sembarangan; STAFF tidak bisa akses halaman/settings (redirect/403 jelas) | P1 |
| UI-SET-04 | PRD-08 UI | Backend error/loading | Buka settings saat API gagal/lambat; cek responsive | Loading/error state jelas; form tidak menampilkan data palsu; layout responsif; tidak ada link 404 | P2 |

### 3.9 Cross-Cutting (Build, Links, Web, Harness, Design, Dokumen)

| ID | Domain/PRD | Prasyarat | Langkah | Expected result | Prioritas |
|---|---|---|---|---|---|
| XC-01 | AGENTS Build | Dependensi terpasang | Jalankan `pnpm harness --only=build` (atau `pnpm harness` penuh) setelah edit terakhir | Semua shared package compile, backend typecheck, dashboard & POS build; exit 0 untuk layer build | P0 |
| XC-02 | AGENTS Links | Build tersedia | Jalankan `pnpm harness --only=links` | Semua link literal internal dan middleware matcher mencocokkan route manifest dashboard/POS; tidak ada target route hilang | P0 |
| XC-03 | AGENTS Web | Build tersedia | Jalankan `pnpm harness --only=web --skip-build` | Semua route halaman yang dibangun (dynamic disampling `harness-id`) dan target link statis tidak 404/5xx | P0 |
| XC-04 | AGENTS API | DB harness SQLite fresh | Jalankan `pnpm harness --only=api --skip-build` | Semua kontrak API harness lolos (login/refresh, anonim, RBAC, scoping, no passwordHash, CRUD, preview 40000, order/status, settings, rules, analytics); exit 0 | P0 |
| XC-05 | DESIGN Design | Edit terakhir selesai | Jalankan `pnpm harness --only=design --skip-build` | Version/date sync, mockup ada & terindeks & SVG statis valid, inventaris komponen/story/export, token groups, kontras WCAG AA, Storybook build lolos | P0 |
| XC-06 | AGENTS Seed | DB seed fresh | Jalankan seed lalu cek data | Tenant `demo`; user `admin@demo.com` password `password123` role SUPER_ADMIN; 19 restaurant `rest1..rest19`; 279 menu `m1..m279`; 1 global rule `PER_MULTIPLE` multiple 6 fee 15000 | P0 |
| XC-07 | AGENTS Prisma | Inspeksi repo | Cek `packages/shared-types/prisma/schema.prisma` provider + pemakaian PrismaClient | Schema Postgres adalah single source; tidak ada perubahan fitur di salinan SQLite `apps/backend/prisma/*`; satu shared PrismaClient per proses | P1 |
| XC-08 | AGENTS IDs | Schema + create path | Cek `Restaurant.id`/`MenuItem.id` tidak punya `@default`; ulangi REST-02/MENU-03 create tanpa id dan seed | Semua create path menyuplai id unik atau schema punya default yang konsisten; seed tetap memakai IDs invoice; delete/update tidak memecah relasi | P0 |
| XC-09 | AGENTS Error Contract | Backend hidup | Untuk tiap domain, picu 400 (body invalid), 401 (tanpa token), 403 (role salah), 404 (id tidak ada/cross-tenant), 409 (duplikat) | Kode status sesuai; body error konsisten; tidak ada handler async yang membunuh proses (`unhandled rejection`/crash) | P0 |
| XC-10 | AGENTS Password | Ada user/login | Scan response seluruh endpoint user/auth | `passwordHash` tidak pernah terserialisasi; password disimpan bcrypt cost 12 | P0 |
| XC-11 | AGENTS Tenant | Dua tenant | Jalankan AUTH-13 dan CUST-05/ORD-13/REST-05/MENU-07/SET-04 | Semua akses lintas tenant 404/tertolak; tidak ada 500; data tidak bocor/berubah | P0 |
| XC-12 | DESIGN Navigation | Build + browser | Telusuri seluruh menu/sidebar/tombol/link dashboard & POS | Tidak ada navigasi ke 404; tidak ada tombol dekoratif tanpa aksi nyata; halaman belum siap ditandai Coming soon atau disembunyikan; 404 page ada | P0 |
| XC-13 | DESIGN Access | Browser/app | Cek kontras teks/tombol utama, focus-visible, target sentuh mobile, reduced motion | Pairing teks AA (primary-700/accent-700/success-700/warning-700/error-600/muted slate-500 sesuai DESIGN); focus ring terlihat; target sentuh >=48px; `prefers-reduced-motion` mematikan animasi | P1 |
| XC-14 | AGENTS Hygiene | Repo git | `git status` + cek file terlarang | Tidak ada `.harness-schema.prisma`, `*.db-journal`, `.env*`, `.neon`, DB sementara yang ter-commit; `JWT_SECRET` wajib di produksi (lihat AUTH-15) | P1 |
| XC-15 | Produk Docs | Setelah perubahan kode | Bandingkan PRD-01..08, STATUS, PROJECT_PLAN, QUICK_REFERENCE, WORK_PLAN, TEST_CASES dengan kode/harness | Tidak ada kontradiksi status/URL/RBAC/kredensial/seed/port; tanggal dan status faktual; temuan QA tercatat dengan bukti | P1 |

---

## 4. Catatan Kontradiksi Kontrak dan Keputusan

| # | Kontradiksi | Sumber | Perlakuan test case | Rekomendasi |
|---|---|---|---|---|
| C1 | UI tenant/user sudah ada di route `/tenants*`, sedangkan PRD-02 dan link/sidebar menulis `/dashboard/tenants` | PRD-02 §4 vs `AGENTS.md` invariant 6 + `apps/dashboard/src/app/(super-admin)/tenants/**` | UI-TNT-* mengikuti route kanonik `/tenants*` (menunggu K1) | Putuskan K1; perbaiki link/sidebar/PRD sekaligus |
| C2 | PRD-01 matriks memberi ADMIN_TENANT `tenant:read`/`tenant:update`, tetapi route `/api/tenants` hanya SUPER_ADMIN dan AGENTS invariant 3 menyatakan hanya SUPER_ADMIN mengelola tenant | PRD-01 §2.5 vs `apps/backend/src/routes/tenants.ts:22` vs AGENTS invariant 3 | AUTH-12/TNT-06 mengikuti AGENTS (403 untuk non-SUPER_ADMIN) | Sinkronkan matriks PRD-01 dan/atau permission map |
| C3 | PRD-05 §2.2 menulis customer POST/PATCH/DELETE hanya ADMIN_TENANT/SUPER_ADMIN, tetapi AGENTS invariant 3 + `packages/auth` memberi STAFF `customer:create` (bukan update/delete) | PRD-05 §2.2 vs `packages/auth/src/index.ts:89-95` + AGENTS invariant 3 | CUST-02 mengikuti AGENTS/auth: STAFF boleh create, update/delete 403 | Perbarui tabel PRD-05 agar konsisten |
| C4 | PRD-01/PRD-04 belum mendefinisikan bentuk payload tiers pada PATCH rule secara eksplisit | PRD-04 §3.4 vs endpoint §3.1 | RULE-08/UI-RULE-05 mengharap tiers tersimpan/terbaca; jika API belum mendukung dicatat sebagai temuan | Backend tetapkan shape payload tiers + tambah test harness |
| C5 | PRD-03 menyebut bulk import CSV atau JSON; dukungan aktual perlu diverifikasi | PRD-03 §4.3 | MENU-05 mewajibkan JSON; CSV dicek sesuai kontrak/PRD dan dicatat bila belum ada | Putuskan apakah CSV wajib gelombang ini |
| C6 | `packages/auth` masih punya fallback `JWT_SECRET` dev, bertentangan dengan AGENTS invariant 7 | `packages/auth/src/index.ts:8` vs AGENTS invariant 7 | AUTH-15 mengharapkan gagal start di produksi tanpa env | Backend perbaiki; catat temuan bila masih ada |
| C7 | `README.md`/`PROJECT_PLAN.md`/`QUICK_REFERENCE.md` masih Fly.io/SQLite + kredensial lama | lihat `WORK_PLAN.md` D5/D8/D9 | XC-15 | Sinkronkan dokumen sesuai keputusan K2 |

---

## 5. Status Verifikasi Awal

**Belum ada eksekusi penuh test case oleh PM/QA pada gelombang ini.** Verifikasi aktual dilakukan setelah arahan/izin Bos dan setelah slice terkait siap, dengan mencatat hasil per ID (lulus/gagal/belum diuji/terblokir) + bukti.

Baseline dari laporan Rani (2026-12-30):

- Harness awal: 69 pass / 48 fail.
- Fix links + web: 8/8 hijau.
- `feature/jastip` sedang mengerjakan auth guard `/api/settings` + `/api/jastip-rules/tenant` dan ID default/create `Restaurant`/`MenuItem` (P0-1/P0-5).
- Review sumber awal menemukan gap yang diperkirakan membuat test case berikut gagal sebelum fix: UI-TNT-01/UI-TNT-04/XC-02/XC-12 (route/link tenant), AUTH-15 (fallback JWT_SECRET), semua UI P1 untuk PRD-03/04/05/06/08 (halaman belum ada), POS-10/11/12/13/14 (fitur POS belum lengkap), XC-04 (API harness belum hijau), XC-15 (dokumen belum sinkron). Ini hipotesis review statis, bukan hasil eksekusi.
