# WORK PLAN — Jastip Monorepo

**Status**: Active  
**Version**: 1.0  
**Last Updated**: 2026-12-30  
**Owner**: pm / QA  
**Base commit**: `8226855` (`feature/pm`)  
**Sources of truth**: `AGENTS.md` (invariants + harness), `PRD-01..08`, `DESIGN.md` v2.1, current code in `apps/**` and `packages/**`.

---

## 1. Tujuan dan Scope

### Tujuan

Menyelesaikan seluruh domain PRD-01..08 secara end-to-end (backend, dashboard, POS, design system, dokumentasi) sampai `pnpm harness` hijau, tanpa melanggar invariant di `AGENTS.md`.

### In scope

- Backend API: auth/RBAC, tenant/user, restaurant/menu, jastip rules, orders/customers, analytics, settings.
- Dashboard UI: halaman untuk seluruh domain PRD, konsisten dengan `DESIGN.md` v2.1 dan route manifest.
- POS UI: tenant resolution, katalog/menu, cart, customer, preview, order, receipt/print, persistensi lokal.
- Shared packages: schema Prisma, `@jastip/auth`, `@jastip/api-client`, `@jastip/ui`, `@jastip/shared-types`.
- Harness `scripts/harness/**`: cek regresi untuk setiap bug fix dan kontrak baru.
- Dokumentasi produk: `PRD-01..08`, `PROJECT_PLAN.md`, `STATUS.md`, `QUICK_REFERENCE.md`, `WORK_PLAN.md`.
- QA test case kontrak: `TEST_CASES.md` (ID, domain/PRD, prioritas, prasyarat, langkah, expected result) beserta verifikasi implementasi/harness terhadap test case dan laporan temuan.

### Out of scope / butuh izin Bos

- Push, PR/MR, merge, publish, deploy, migrasi database produksi (Neon/Render): satu izin terpisah per aksi, setelah Bos menyetujui.
- Fitur di luar PRD (misalnya POS offline penuh/service worker, integrasi pembayaran nyata, notifikasi nyata) tanpa persetujuan scope dari Bos.
- Perubahan token/warna/versi design system di luar kebutuhan halaman (design system v2.1 sudah sinkron).
- Implementasi perbaikan temuan QA di kode produk/harness (dikerjakan frontend/backend/designer/harness-verifier; PM/QA hanya menyusun test case dan melaporkan temuan).

### Baseline saat ini (2026-12-30)

| Fakta | Status |
|---|---|
| Commit kerja | `8226855` di `feature/pm`; semua branch kerja menunjuk commit yang sama |
| Harness awal | 69 pass / 48 fail (laporan Rani) |
| Fix links + web | 8/8 hijau setelah perbaikan (laporan Rani) |
| Sedang dikerjakan di `feature/jastip` | Auth guard `/api/settings` + `/api/jastip-rules/tenant`; ID default/create `Restaurant` & `MenuItem` (belum masuk ke `8226855`) |
| Design system | 55 komponen/story tersinkron dari `main`; `DESIGN.md` v2.1 (2026-12-30) |
| Seed terverifikasi | tenant `demo`, `admin@demo.com` / `password123`, 19 restoran, 279 menu, 1 global rule `PER_MULTIPLE` multiple 6 fee 15000 |
| Prisma | `packages/shared-types/prisma/schema.prisma` provider `postgresql`; `apps/backend/prisma/*` masih salinan SQLite usang |

### Ketidaksesuaian dokumen vs kode yang harus dibereskan

| # | Temuan | Bukti | Pemilik |
|---|---|---|---|
| D1 | PRD-02 menulis UI tenant "404" dan route `/dashboard/tenants`, padahal halaman sudah ada di route `/tenants`, `/tenants/new`, `/tenants/[id]`, `/tenants/[id]/users/...`. Sebaliknya sidebar dan link internal tenant masih menunjuk `/dashboard/tenants` | `apps/dashboard/src/app/(super-admin)/tenants/**`; `apps/dashboard/src/app/(super-admin)/layout.tsx:25`; `tenants/page.tsx:128-169` | frontend + pm |
| D2 | Sidebar dan Quick Actions dashboard menautkan route yang belum dibangun (`/dashboard/menu`, `/dashboard/orders`, `/dashboard/rules`, `/dashboard/global-rules`, `/dashboard/analytics`, `/dashboard/settings`), melanggar aturan `DESIGN.md` §9 "No navigation to 404" | `apps/dashboard/src/app/(super-admin)/layout.tsx:25-31`; `apps/dashboard/src/app/(super-admin)/dashboard/page.tsx:229,348,369,417` | frontend |
| D3 | PRD-03, PRD-04, PRD-05, PRD-06, PRD-08 benar bahwa UI dashboard belum ada (hanya backend + sebagian POS) | `find apps/dashboard/src/app` hanya route login, dashboard, tenants | frontend + designer |
| D4 | PRD-07 menyebut komponen belum diekstrak; kode kini punya `CategoryFilter`, `CustomerForm`, `PaymentModal`, `ReceiptPreview`, dan resolusi subdomain di `(pos)/layout.tsx`; halaman utama masih 402 baris dan belum ada persistensi cart/search/receipt lengkap | `apps/pos/src/app/(pos)/page.tsx`; `apps/pos/src/components/*`; `apps/pos/src/app/(pos)/layout.tsx:16-66` | frontend + designer |
| D5 | `README.md`, `PROJECT_PLAN.md`, `QUICK_REFERENCE.md` masih menulis Fly.io/SQLite, kredensial lama (`admin@jastip.com`, 5 user/4 restoran/17 menu), port POS 3001/4000, dan target deploy lama | `README.md:4,99-127`; `PROJECT_PLAN.md:15,92,149`; `QUICK_REFERENCE.md:2-8,28,61,80` | pm (README perlu koordinasi/izin) |
| D6 | Matriks izin PRD-01 memberi `ADMIN_TENANT` `tenant:read`/`tenant:update`; `packages/auth` memang memberikannya, tetapi `tenants.ts` mensyaratkan role `SUPER_ADMIN` dan `AGENTS.md` invariant 3 menyatakan hanya `SUPER_ADMIN` yang mengelola tenant. Matriks harus diselaraskan | `PRD-01-auth-rbac.md` §2.5; `packages/auth/src/index.ts:74-90`; `apps/backend/src/routes/tenants.ts:22` | pm + backend |
| D7 | `packages/auth` memakai fallback `JWT_SECRET || 'dev-secret-change-in-production'`, sedangkan invariant 7 mewajibkan `JWT_SECRET` di produksi | `packages/auth/src/index.ts:8` | backend |
| D8 | `STATUS.md` terakhir 2026-10-28 dan belum mencakup sinkronisasi design system, harness, serta status PRD-02 terbaru | `STATUS.md` | pm |
| D9 | `PRD-01..08` masih bertanggal 2025-10-28 dan belum mencerminkan status UI/POS terbaru | `PRD-*.md` header | pm |

---

## 2. Definisi Selesai Global

1. `pnpm harness` exit 0 untuk semua layer (`build`, `links`, `web`, `api`, `design`) setelah edit terakhir.
2. Setiap bug fix punya check harness yang gagal sebelum fix dan lolos setelahnya; perubahan kontrak memperbarui ekspektasi harness di change yang sama.
3. Semua invariant `AGENTS.md` (single Prisma schema, ID, RBAC per action, tenant scoping, error contract 400/401/403/404/409, route URLs, token, Prisma client tunggal, design system sync) terpenuhi.
4. Tidak ada link internal ke route 404; tidak ada tombol/navigasi dekoratif.
5. Dokumen produk sinkron dengan kode dan seed terverifikasi.
6. Tidak ada push/merge/deploy/migrasi DB tanpa izin Bos.
7. `TEST_CASES.md` mencakup acceptance criteria PRD-01..08 + cross-cutting; verifikasi aktual terhadap implementasi/harness dilaporkan dengan status lulus/gagal/belum diuji dan bukti, tanpa mengubah kode produk atau `scripts/harness/**`.

---

## 3. Daftar Pekerjaan Prioritas

### P0 — Kontrak, blocker, dan keamanan (harus selesai lebih dulu)

| ID | Pekerjaan | Pemilik | Acceptance |
|---|---|---|---|
| P0-1 | Selesaikan auth guard `/api/settings` dan `/api/jastip-rules/tenant` + aturan create/default ID `Restaurant` & `MenuItem` (sedang berjalan) | jastip (backend), verifikasi harness-verifier | Test API harness hijau: anonim ditolak 401/403 tanpa crash; STAFF/ADMIN_TENANT sesuai izin; create restaurant/menu tanpa `id` tidak error |
| P0-2 | Audit cepat RBAC per action semua route mutasi + scoping tenant (`tenantId` dari JWT, `?tenantId`/body hanya SUPER_ADMIN, cross-tenant 404) | backend | Semua route mutasi memeriksa permission spesifik; harness API/regresi hijau |
| P0-3 | Wajibkan `JWT_SECRET` di produksi (tanpa fallback hardcoded); jaga token access 15m/refresh 7d, tanpa `passwordHash` di response | backend | Build/start gagal jelas bila `JWT_SECRET` hilang di `NODE_ENV=production`; harness auth hijau |
| P0-4 | Putuskan dan terapkan konvensi route dashboard: `/tenants*` (sesuai `AGENTS.md` invariant 6 + mockup) dan `/dashboard/*` untuk domain lain; hapus/ubah link mati di sidebar & quick actions, atau tandai "Coming soon" sampai halaman jadi | pm (dokumen) + frontend (kode) | `pnpm harness --only=links,web` hijau; tidak ada link ke route yang tidak ada |
| P0-5 | Lengkapi layer API harness sampai hijau (awal 48 fail) | harness-verifier + jastip/backend | `pnpm harness --only=api` hijau; tidak memakai perilaku Postgres-only di test SQLite |
| P0-6 | Sinkronkan dokumen produk: status/URL/RBAC PRD, `STATUS.md`, `PROJECT_PLAN.md`, `QUICK_REFERENCE.md`; usulkan perbaikan `README.md` | pm | Tidak ada kontradiksi PRD ↔ AGENTS ↔ DESIGN ↔ kode; kredensial/seed/port terverifikasi |
| P0-7 | Susun test case kontrak PRD-01..08 + cross-cutting di `TEST_CASES.md`: ID, domain/PRD, prioritas, prasyarat, langkah, expected result; catat cakupan & kontradiksi kontrak | pm / QA | `TEST_CASES.md` ada; tiap domain PRD-01..08 punya kasus; kolom lengkap; cakupan/pengecualian eksplisit; tidak mengubah kode produk/harness |

### P1 — Domain fungsional (dashboard, POS, backend)

| ID | Pekerjaan | Pemilik | Acceptance |
|---|---|---|---|
| P1-1 | PRD-02 Tenant & User UI: perbaiki URL/link ke `/tenants*`; list/search/filter/pagination tenant; create/edit/deactivate tenant; stats cards; tab Users; create/edit/deactivate user; role dropdown hanya ADMIN_TENANT/STAFF | frontend (+ designer review) | Semua aksi UI memanggil API yang benar; error 400/401/403/404/409 tampil; tidak ada link mati; route manifest/link/web hijau |
| P1-2 | PRD-03 Restaurant & Menu UI: list/form/detail restoran, jastip override, list menu per kategori, filter/search, inline edit harga/ketersediaan/includeJastip, form menu, bulk import | frontend (+ designer) | Restaurant/menu create/update/delete/override bekerja; validasi harga positif & kategori wajib; tenant scoping; link/web hijau |
| P1-3 | PRD-04 Rules UI: halaman global rules (SUPER_ADMIN) + tenant rules (ADMIN_TENANT) dengan preview calculator, editor tier, tombol Customize/kembali ke global | frontend (+ designer) | Hanya SUPER_ADMIN bisa ubah global; tenant bisa inherit/custom; preview fee sesuai tipe `PER_UNIT`/`PER_MULTIPLE`/`PER_ORDER`/`TIERED`; override priority benar |
| P1-4 | PRD-05 Orders & Customers UI: list filter status/payment/tanggal/cari customer; detail order dengan breakdown fee/tax/ongkir; update status/payment; cancel; CRUD customer + riwayat order | frontend (+ designer) | Order list/detail/status/payment/cancel bekerja; breakdown sama dengan preview API; customer CRUD + riwayat; error/tenant scoping benar |
| P1-5 | PRD-06 Analytics UI: halaman `/dashboard/analytics` dengan tab Penjualan, Menu Terlaris, Kategori, Restoran (SUPER_ADMIN), filter tanggal/periode/tenant, tabel/chart, export CSV sesuai PRD | frontend (+ designer) | Data sesuai endpoint analytics; tab Restoran hanya SUPER_ADMIN; empty state jujur; link/web hijau |
| P1-6 | PRD-08 Settings UI: 7 tab (Branding, Operasional, Jastip, POS, Notifikasi, Integrasi, Custom Fields), simpan per tab, peringatan unsaved changes, validasi field | frontend (+ designer) | GET/PATCH `/api/settings` benar; STAFF tidak bisa akses; field sensitif tidak tampil sembarangan; link/web hijau |
| P1-7 | PRD-07 POS: pertahankan resolusi subdomain + redirect mismatch; persist cart/restoran di `localStorage`; search/filter + category tabs; receipt print; customer lookup phone→name; ekstraksi komponen lanjutan; halaman history/settings bila disepakati | frontend (+ designer) | Cart & restoran bertahan setelah refresh; tidak ada kebocoran data antar tenant; alur preview→submit→receipt berjalan; tidak ada link mati |
| P1-8 | Lengkapi kontrak backend yang belum terverifikasi untuk PRD-02..08: error contract, validasi zod, `autoConfirmOrders`/prefix order number, analytics filter, settings merge/validasi | backend | Semua endpoint mengembalikan status 400/401/403/404/409 sesuai `AGENTS.md`; harness API + cek regresi hijau |

### P2 — Kualitas, design, dan penutupan

| ID | Pekerjaan | Pemilik | Acceptance |
|---|---|---|---|
| P2-1 | Mockup visual untuk layar yang belum ada di `design/mockups/` (menu, orders, analytics, settings, rules) dan indeks di `design/README.md` | designer | SVG statis valid, terindeks, `pnpm harness --only=design` hijau |
| P2-2 | Review komponen/story yang dipakai halaman baru; pastikan semua komponen diekspor dari `packages/ui/src/index.ts`, terdokumentasi di `UI_RULES.md`, punya `*.stories.tsx`, kontras AA | designer | `pnpm harness --only=design` hijau; tidak ada komponen tanpa story/export |
| P2-3 | Review kualitas + security pass (tenant scoping, passwordHash, JWT, CORS, input validation) | reviewer/security-reviewer + backend | Tidak ada temuan blocker; temuan diperbaiki atau dicatat dengan persetujuan |
| P2-4 | Sinkronisasi akhir dokumen produk + laporan status/risiko | pm | `STATUS.md` faktual bertanggal, PRD/QUICK_REFERENCE/PROJECT_PLAN konsisten dengan kode dan hasil harness |
| P2-5 | Gate akhir `pnpm harness` setelah edit terakhir | orchestrator/harness-verifier | Exit 0 semua layer; hasil dilaporkan ke Bos |
| P2-6 | Verifikasi implementasi/hasil harness terhadap `TEST_CASES.md`, catat status lulus/gagal/belum diuji + bukti, laporkan temuan ke rani/Bos (tanpa edit kode produk/harness) | pm / QA | Laporan verifikasi aktual; temuan punya ID test case + bukti (`file:line`/perintah/output); kegagalan diteruskan ke pemilik slice |

---

## 4. Pembagian Tugas per Worker

Write set dijaga terpisah agar aman dikerjakan paralel. Perubahan kontrak bersama (schema Prisma, `packages/auth`, bentuk API, URL route) dikerjakan **berurutan**, bukan paralel.

| Worker | Write set utama | Deliverable |
|---|---|---|
| **designer** | `DESIGN.md`, `apps/*/DESIGN.md`, `packages/ui/UI_RULES.md`, `packages/ui/src/design-system/tokens.ts`, `design/mockups/**`, `packages/ui/src/components/**` + stories | Mockup layar baru, komponen/story yang dibutuhkan halaman, verifikasi `pnpm harness --only=design`; tidak menyentuh logika bisnis/backend |
| **frontend** | `apps/dashboard/src/**`, `apps/pos/src/**` (kecuali kontrak bersama) | P0-4, P1-1..P1-7; halaman dashboard/POS berfungsi, link/route konsisten, error state & empty state; lapor kebutuhan komponen ke designer |
| **backend** | `apps/backend/src/**`, `packages/shared-types/prisma/schema.prisma`, `packages/shared-types/prisma/seed.ts`, `packages/auth/src/**`, `packages/api-client/src/**` | P0-2, P0-3, P1-8; melengkapi fix jastip setelah kontrak selesai; pastikan satu Prisma client bersama, scoping tenant, error contract, tanpa passwordHash |
| **jastip** | Slice backend yang sedang dikerjakan (`P0-1`: auth guard settings/jastip-rules + ID Restaurant/MenuItem) | Selesaikan P0-1 dan serahkan ke backend/harness-verifier setelah API hijau; tidak paralel dengan perubahan schema/auth lain |
| **pm / QA** | `PRD-01..08`, `PROJECT_PLAN.md`, `STATUS.md`, `QUICK_REFERENCE.md`, `WORK_PLAN.md`, `TEST_CASES.md`, laporan QA | P0-4 (dokumen), P0-6, P0-7, P2-4, P2-6; jaga scope, prioritas, acceptance criteria, status faktual; susun & jaga test case kontrak; verifikasi implementasi/hasil harness terhadap test case dan laporkan temuan; tidak mengubah `apps/**`, `packages/**`, `scripts/harness/**`, dokumen design, atau kode produk lain |
| **harness-verifier** | `scripts/harness/**`, `AGENTS.md` | P0-5; menambah cek regresi yang gagal sebelum fix dan lolos sesudahnya, menjalankan layer; tidak mengubah kode produk |
| **orchestrator/rani** | Integrasi, urutan merge, gate akhir | Menyelesaikan konflik/urutan branch, meminta izin Bos untuk aksi ship, menjalankan `pnpm harness` final |

Catatan kepemilikan:

- `packages/ui` adalah milik designer; frontend memakai komponen yang sudah ada dan mengajukan kebutuhan baru ke designer.
- `packages/api-client` dan `packages/auth` adalah kontrak bersama; backend mengubahnya secara berurutan dan memberi tahu frontend setelah stabil.
- `README.md` belum tercantum di scope dokumen pm pada `.omp/agents/product-manager.md`; usulan perbaikannya dilaporkan ke rani/Bos untuk diputuskan pemiliknya.

---

## 5. Urutan dan Ketergantungan

```mermaid
flowchart TD
  A[P0-1 jastip: auth guard + ID create] --> B[P0-5 harness API hijau]
  A --> C[P0-2/3 backend: RBAC, tenant scoping, JWT_SECRET]
  C --> B
  D[P0-4 keputusan route + link mati] --> E[P1-1 Tenant/User UI di /tenants]
  D --> F[P1-2..P1-6 halaman dashboard baru]
  G[P2-1/P2-2 designer: mockup + komponen] --> F
  G --> H[P1-7 POS polish]
  B --> F
  B --> H
  E --> I[P2-3 review + security]
  F --> I
  H --> I
  I --> J[P2-4 sinkron dokumen]
  J --> K[P2-5 pnpm harness final]
  K --> L[Ship hanya dengan izin Bos]
```

Urutan praktis:

1. **Fase 0 — Kontrak & blocker**: selesaikan P0-1 (jastip), putuskan konvensi route (P0-4), siapkan P0-2/P0-3 (backend), mulai P0-6 (pm). Designer menyiapkan mockup/komponen yang tidak bergantung backend.
2. **Fase 1 — Hijaukan harness dasar**: P0-5 (`--only=api`), P0-4 (`--only=links,web`), pastikan `--only=design` tetap hijau.
3. **Fase 2 — Dashboard domain**: frontend mengerjakan P1-1 sampai P1-6 per domain setelah route dan API stabil; designer merilis komponen/mockup yang dibutuhkan; backend menyelesaikan P1-8 untuk endpoint yang dipakai.
4. **Fase 3 — POS**: P1-7 paralel dengan dashboard selama write set `apps/pos` terpisah dan kontrak API tidak berubah.
5. **Fase 4 — Penutupan**: review/security P2-3, sinkron dokumen P2-4, gate `pnpm harness` penuh P2-5. Push/merge/deploy/migrasi hanya dengan izin Bos.

Aturan ketergantungan:

- Jangan mulai halaman yang memanggil endpoint yang kontraknya masih diubah.
- Perubahan `schema.prisma`, `@jastip/auth`, izin RBAC, bentuk response API, dan URL route = **sequential**; satu pemilik pada satu waktu.
- Frontend tidak menunggu backend untuk halaman yang bisa memakai hook/API yang sudah ada; mock data tidak boleh masuk produksi.
- P0-7 (`TEST_CASES.md`) dapat dimulai paralel sejak Fase 0; verifikasi QA (P2-6) dijalankan setelah P0-5 dan setiap slice selesai, lalu final setelah P2-5.

---

## 6. Acceptance Criteria per Domain

### PRD-01 Auth & RBAC

- `POST /api/auth/login` mengembalikan access + refresh; refresh/me/logout/register berfungsi; access 15m, refresh 7d; bcrypt cost 12; password min 6.
- Endpoint terproteksi menolak anonim dengan 401/403 tanpa crash; `passwordHash` tidak pernah diserialisasi.
- Permission dicek per action; STAFF tidak bisa mutasi menu/restoran/order/customer/settings/rules/user; ADMIN_TENANT hanya tenant sendiri; hanya SUPER_ADMIN kelola tenant & global rules.
- `JWT_SECRET` wajib di produksi (tanpa fallback hardcoded).
- UI login dashboard & POS berfungsi, redirect sesuai role, tidak ada error palsu pada state awal.

### PRD-02 Tenant & User

- Route kanonik `/tenants`, `/tenants/new`, `/tenants/:id`, `/tenants/:id/users`, `/tenants/:id/users/new`, `/tenants/:id/users/:userId` (+ edit) ada dan semua link mengarah ke route tersebut.
- CRUD tenant + stats + soft delete (deactivate); CRUD user per tenant; role dropdown hanya ADMIN_TENANT/STAFF; validasi email unik & password min 6.
- Response tidak membocorkan `passwordHash`; cross-tenant user → 404; ADMIN_TENANT tidak bisa akses manajemen tenant global.

### PRD-03 Restaurant & Menu

- CRUD restoran + override jastip; CRUD menu + bulk import + categories; create tanpa `id` berhasil (default atau id eksplisit unik) dan seed `rest1..rest19`, `m1..m279` tetap valid.
- Filter `search`, `category`, `restaurantId`, `isAvailable`, pagination; validasi harga positif, kategori wajib.
- UI list/form/detail/inline edit/bulk import berfungsi; tenant scoping konsisten.

### PRD-04 Jastip Rules

- Global rule hanya SUPER_ADMIN (GET semua role yang berhak); tenant rule ADMIN_TENANT/SUPER_ADMIN dengan `useGlobalRule` inherit/custom; tier tersimpan.
- Perhitungan `PER_UNIT`, `PER_MULTIPLE`, `PER_ORDER`, `TIERED`, `minOrderQty`, `maxFee`, prioritas `MenuItem.jastipFeeSpecial` > override restoran > tenant rule > global rule.
- Preview order contoh: subtotal 20000 + jastip 15000 + ongkir 5000 = 40000 sesuai harness.
- UI global/tenant rules dengan preview calculator; tenant tidak bisa ubah global.

### PRD-05 Orders & Customers

- List/detail/preview/create/status/payment/cancel order; status transition valid; order number `ORD-YYYYMMDD-XXXX`; breakdown fee/tax/ongkir konsisten dengan rules engine.
- CRUD customer + riwayat order; pencarian; tenant scoping; cross-tenant 404.
- UI list filter, detail breakdown, aksi status/payment/cancel, customer list/form/detail; error contract 400/401/403/404/409.

### PRD-06 Analytics

- Endpoint sales/top-items/by-category/revenue-by-restaurant sesuai parameter dan response PRD; `revenue-by-restaurant` SUPER_ADMIN only; tenant scoping.
- UI `/dashboard/analytics` dengan tab dan filter; hanya SUPER_ADMIN melihat tab Restoran; empty state jujur; export CSV sesuai PRD.

### PRD-07 POS

- Resolusi tenant subdomain (`toko-a.jastip.com`) + fallback localStorage/query di localhost; mismatch tenant → redirect; API memakai tenant yang benar.
- Alur pilih restoran → filter menu → cart → customer → preview → submit → receipt; error toast; logout.
- Cart dan restoran bertahan setelah refresh; search/filter/kategori; komponen diekstrak; tidak ada link 404; POS settings/history bila disepakati.

### PRD-08 Settings

- `GET/PATCH /api/settings` hanya ADMIN_TENANT/SUPER_ADMIN (bukan STAFF/anonim), scoping tenant, validasi JSON.
- UI 7 tab dengan form, tombol simpan, peringatan unsaved changes, field sensitif (API key/password) ditangani aman.
- Backend/keys sesuai struktur `TenantSettings` PRD.

### Design system

- `pnpm harness --only=design` hijau: versi/tanggal sinkron, mockup ada & terindeks, validitas SVG statis, inventaris komponen/story/export, kontras WCAG AA, Storybook build.
- Semua halaman baru mengikuti `DESIGN.md` v2.1: warna, radius, spacing, tipografi, tanpa navigasi 404, target sentuh ≥48px, fokus terlihat.

### Dokumentasi

- `PRD-01..08`, `PROJECT_PLAN.md`, `STATUS.md`, `QUICK_REFERENCE.md`, `WORK_PLAN.md` tidak saling bertentangan dan sesuai kode terverifikasi.
- Kredensial/seed di dokumen hanya angka yang terverifikasi dari seed: `demo`, `admin@demo.com` / `password123`, 19 restoran, 279 menu, rule global `PER_MULTIPLE` multiple 6 fee 15000.

### QA / Test Case (PM/QA)

- `TEST_CASES.md` memuat test case kontrak untuk seluruh PRD-01..08 + cross-cutting; setiap baris wajib punya ID, domain/PRD, prioritas, prasyarat, langkah, dan expected result.
- Setiap acceptance criteria di §6 tertelusuri ke minimal satu test case; cakupan bertahap dan pengecualian dicatat eksplisit (tidak mengurangi scope PRD).
- Verifikasi QA dilakukan terhadap implementasi/harness aktual setelah perubahan; laporan memuat status lulus/gagal/belum diuji, bukti (perintah/output/`file:line`), dan temuan ber-ID test case.
- QA tidak mengubah kode produk (`apps/**`, `packages/**`), `scripts/harness/**`, atau dokumen design; perbaikan temuan diserahkan ke pemilik slice.

---

## 7. Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Konvensi route dashboard bertentangan (PRD `/dashboard/tenants` vs kode `/tenants` vs sidebar) | Link 404, harness links/web merah, pekerjaan frontend salah arah | Putuskan lebih dulu di P0-4 mengikuti `AGENTS.md` invariant 6 + mockup (`/tenants*`), update PRD/sidebar/link dalam satu perubahan |
| Perubahan kontrak bersama dikerjakan paralel | Konflik merge, tipe/harness pecah | Schema, auth, RBAC, response API, URL = sequential; satu pemilik; rebase sebelum mulai slice |
| Harness API 48 fail dan bug API masih terbuka | Frontend memanggil API rusak; regresi | P0-1/P0-5 sebelum integrasi halaman; tiap fix tambah cek regresi; jaga `--only=api` hijau |
| SQLite harness tidak menguji perilaku Postgres (`mode: 'insensitive'`, raw SQL) | Bug hanya muncul di Neon | Test harness bebas Postgres-only; verifikasi Postgres nyata terpisah hanya setelah izin Bos |
| ID `Restaurant`/`MenuItem` tanpa `@default` | Create gagal bila id tidak disuplai | Samakan semua create path dengan schema; harness create restoran/menu wajib hijau |
| `JWT_SECRET` fallback dev terbawa ke produksi | Keamanan token lemah | P0-3 wajib gagal start di produksi tanpa env; review security P2-3 |
| Matriks izin PRD-01 vs kode tidak sinkron | Implementation/QA salah asumsi izin | PM perbarui matriks; backend verifikasi guard per action lewat harness |
| Dokumen produk sudah drift (README/PROJECT_PLAN/QUICK_REFERENCE) | Onboarding/deploy salah | P0-6 dan P2-4 sinkron di milestone; jangan klaim tanpa cek kode |
| Cakupan 8 domain terlalu besar untuk satu gelombang | Selesai setengah, scope melebar | Kerjakan per domain vertikal (UI+API+check+doc), prioritas P0→P1; jangan parallelisasi kontrak; minta keputusan Bos untuk fitur di luar PRD |
| Aksi ship/migrasi tanpa izin | Pelanggaran aturan Bos | Semua push/PR/merge/deploy/migrasi menunggu izin eksplisit Bos; tracker `--decision` untuk hal yang butuh keputusan |
| PM/QA tidak sengaja mengubah kode produk/harness saat verifikasi | Konflik write set, melanggar batas peran | PM/QA hanya menulis dokumen produk + `TEST_CASES.md`/laporan; perbaikan temuan diteruskan ke frontend/backend/designer/harness-verifier |

---

## 8. Keputusan yang Masih Dibutuhkan

| # | Pertanyaan | Rekomendasi |
|---|---|---|
| K1 | Konfirmasi route kanonik: `/tenants*` untuk tenant/user (sesuai `AGENTS.md` + mockup) dan `/dashboard/*` untuk domain lain? | Ya, ikuti `AGENTS.md` invariant 6; perbaiki sidebar/link now, PRD-02 ikut |
| K2 | Apakah `README.md` di luar scope pm boleh diperbarui pm, atau pemilik lain? | Beri izin/assign ke pm agar tidak drift |
| K3 | Apakah P1-5 wajib ekspor CSV dan P1-7 wajib halaman `/pos/history` + `/pos/settings` di iterasi ini? | Kerjakan yang tercantum PRD; konfirmasi bila ingin ditunda |
| K4 | Siapa yang merge `feature/jastip` dan kapan, sebelum frontend mulai P1? | rani/orchestrator setelah P0-1 + API hijau |
| K5 | Apakah perbaikan produksi (JWT_SECRET, migrasi DB) butuh aksi terpisah di luar harness? | Cukup cek kode + harness dulu; deploy/migrasi nanti dengan izin Bos |
