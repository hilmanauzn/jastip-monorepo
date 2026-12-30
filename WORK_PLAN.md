# WORK PLAN — Jastip Monorepo
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Rencana kerja, prioritas, dan keputusan K1-K5 di dokumen ini dibuat untuk
> konsep lama multi-tenant POS resto dan tidak berlaku.
> Konsep produk sudah direset menjadi platform multi-tenant white-label jastip.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Status**: Approved (keputusan Bos 2026-12-30; commit lokal `feature/pm`)  
**Version**: 1.2  
**Last Updated**: 2026-12-30  
**Owner**: pm / QA  
**Branch rencana**: `feature/pm` @ `8b11e22` (dokumen) · **Kode rujukan**: `ce37bbc` (`feature/fullstack`, `origin/feature/jastip`)  
**Sources of truth**: `AGENTS.md` (invariants + harness), `PRD-01..08`, `DESIGN.md` v2.1, current code in `apps/**` and `packages/**`.  
**SDLC acuan kerja**: §9 (wajib diikuti semua worker).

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
- Implementasi perbaikan temuan QA di kode produk/harness (dikerjakan fullstack/designer; PM/QA hanya menyusun test case dan melaporkan temuan).

### Baseline saat ini (2026-12-30)

| Fakta | Status |
|---|---|
| Branch rencana | `feature/pm` @ `8b11e22` (dokumen `WORK_PLAN.md` + `TEST_CASES.md`) |
| Kode rujukan | `feature/fullstack` / `origin/feature/jastip` @ `ce37bbc`; sudah di-push ke origin; worktree `jastip` sudah dihapus; belum di-merge ke `main` (`origin/main` @ `2439063`) |
| Worker aktif | designer, pm (PM/QA), fullstack |
| Harness aktual | `pnpm harness` 97 pass / 0 fail / 0 skip: build 7, links 4, web 4, api 63, design 19 (laporan Rani atas `ce37bbc`) |
| Status P0 | P0-1, P0-4 (kode), P0-5, P0-7 selesai; P0-2 belum terbukti; P0-3 terbuka (`JWT_SECRET` fallback); P0-6 sebagian |
| Design system | 44 komponen non-story + 28 `*.stories.tsx` di `packages/ui/src/components` (verifikasi `find`, 2026-12-30); `DESIGN.md` v2.1 (2026-12-30) |
| Seed terverifikasi | tenant `demo`, `admin@demo.com` / `password123`, 19 restoran, 279 menu, 1 global rule `PER_MULTIPLE` multiple 6 fee 15000 |
| Prisma | `packages/shared-types/prisma/schema.prisma` provider `postgresql`; `apps/backend/prisma/*` masih salinan SQLite usang |

### Ketidaksesuaian dokumen vs kode yang harus dibereskan

| # | Temuan | Bukti | Pemilik |
|---|---|---|---|
| D1 | PRD-02 menulis UI tenant "404" dan route `/dashboard/tenants`; di `ce37bbc` halaman sudah berada di `/tenants*` dan seluruh link internal tenant sudah diperbaiki. PRD-02 masih perlu diselaraskan | `PRD-02` §4; `ce37bbc` `apps/dashboard/src/app/(super-admin)/tenants/**` dan `layout.tsx:16-17` | pm/QA + fullstack |
| D2 | Sidebar dan Quick Actions dashboard dulu menautkan route yang belum dibangun; di `ce37bbc` sidebar hanya Overview + Toko (`/tenants`) dan Quick Actions ke `/tenants*`, links/web 4/4 hijau. Aturan ini harus dijaga saat menambah halaman P1 | `ce37bbc:apps/dashboard/src/app/(super-admin)/layout.tsx:16-17`; `ce37bbc:apps/dashboard/src/app/(super-admin)/dashboard/page.tsx` | fullstack |
| D3 | PRD-03, PRD-04, PRD-05, PRD-06, PRD-08 benar bahwa UI dashboard belum ada (hanya backend + sebagian POS) | `find apps/dashboard/src/app` di `ce37bbc` hanya route login, dashboard, tenants | fullstack + designer |
| D4 | PRD-07 menyebut komponen belum diekstrak; kode kini punya `CategoryFilter`, `CustomerForm`, `PaymentModal`, `ReceiptPreview`, dan resolusi subdomain di `(pos)/layout.tsx`; halaman utama masih 402 baris dan belum ada persistensi cart/search/receipt lengkap | `apps/pos/src/app/(pos)/page.tsx`; `apps/pos/src/components/*`; `apps/pos/src/app/(pos)/layout.tsx:16-66` | fullstack + designer |
| D5 | `README.md`, `PROJECT_PLAN.md`, `QUICK_REFERENCE.md` masih menulis Fly.io/SQLite, kredensial lama (`admin@jastip.com`, 5 user/4 restoran/17 menu), port POS 3001/4000, dan target deploy lama | `README.md:4,99-127`; `PROJECT_PLAN.md:15,92,149`; `QUICK_REFERENCE.md:2-8,28,61,80` | pm (README perlu koordinasi/izin) |
| D6 | Matriks izin PRD-01 memberi `ADMIN_TENANT` `tenant:read`/`tenant:update`; `packages/auth` memang memberikannya, tetapi `tenants.ts` mensyaratkan role `SUPER_ADMIN` dan `AGENTS.md` invariant 3 menyatakan hanya `SUPER_ADMIN` yang mengelola tenant. Matriks harus diselaraskan | `PRD-01-auth-rbac.md` §2.5; `packages/auth/src/index.ts:74-90`; `apps/backend/src/routes/tenants.ts:22` | pm/QA + fullstack |
| D7 | `packages/auth` memakai fallback `JWT_SECRET || 'dev-secret-change-in-production'`, sedangkan invariant 7 mewajibkan `JWT_SECRET` di produksi; masih ada di `ce37bbc` | `ce37bbc:packages/auth/src/index.ts:8` | fullstack |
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

| ID | Pekerjaan | Pemilik | Status | Acceptance |
|---|---|---|---|---|
| P0-1 | Auth guard `/api/settings` dan `/api/jastip-rules/tenant` + aturan create/default ID `Restaurant` & `MenuItem` | fullstack | **Selesai di `ce37bbc`**: guard auth/role ditambahkan; `Restaurant.id`/`MenuItem.id` memakai `@default(cuid())`; API harness 63 lolos (laporan Rani) | Test API harness hijau: anonim ditolak 401/403 tanpa crash; STAFF/ADMIN_TENANT sesuai izin; create restaurant/menu tanpa `id` tidak error |
| P0-2 | Audit RBAC per action semua route mutasi + scoping tenant (`tenantId` dari JWT, `?tenantId`/body hanya SUPER_ADMIN, cross-tenant 404) | fullstack | **Belum terbukti selesai** — perlu audit/verifikasi independen; `ce37bbc` menyentuh guard/scoping beberapa route tetapi belum ada bukti lengkap per action | Semua route mutasi memeriksa permission spesifik; harness API/regresi hijau |
| P0-3 | Wajibkan `JWT_SECRET` di produksi (tanpa fallback hardcoded); jaga token access 15m/refresh 7d, tanpa `passwordHash` di response | fullstack | **Terbuka** — fallback `JWT_SECRET` masih ada di `ce37bbc:packages/auth/src/index.ts:8` | Build/start gagal jelas bila `JWT_SECRET` hilang di `NODE_ENV=production`; harness auth hijau |
| P0-4 | Konvensi route dashboard `/tenants*` (sesuai `AGENTS.md` invariant 6 + mockup) dan `/dashboard/*` untuk domain lain; hapus/ubah link mati di sidebar & quick actions | pm/QA (dokumen) + fullstack (kode) | **Kode selesai di `ce37bbc`**: sidebar hanya Overview + Toko (`/tenants`), quick action ke `/tenants*`; links 4/web 4 hijau (laporan Rani). **K1 dikonfirmasi Bos**: `/tenants*` tenant/user, `/dashboard/*` domain lain; PRD-02 disinkronkan di P0-6 | `pnpm harness --only=links,web` hijau; tidak ada link ke route yang tidak ada |
| P0-5 | Lengkapi layer API harness sampai hijau | fullstack (verifikasi koordinator) | **Selesai**: `pnpm harness` 97 pass / 0 fail / 0 skip, API 63 lolos (laporan Rani atas `ce37bbc`) | `pnpm harness --only=api` hijau; tidak memakai perilaku Postgres-only di test SQLite |
| P0-6 | Sinkronkan dokumen produk: status/URL/RBAC PRD, `STATUS.md`, `PROJECT_PLAN.md`, `QUICK_REFERENCE.md`, `README.md` | pm/QA | **Sebagian** — `WORK_PLAN.md` + `TEST_CASES.md` selesai; **K1 dikonfirmasi**, **K2: `README.md` di-assign ke pm**; PRD/STATUS/PROJECT_PLAN/QUICK_REFERENCE/README masih perlu disinkronkan | Tidak ada kontradiksi PRD ↔ AGENTS ↔ DESIGN ↔ kode; kredensial/seed/port terverifikasi |
| P0-7 | Susun test case kontrak PRD-01..08 + cross-cutting di `TEST_CASES.md`: ID, domain/PRD, prioritas, prasyarat, langkah, expected result; catat cakupan & kontradiksi kontrak | pm/QA | **Selesai**: `TEST_CASES.md` 138 test case (commit `8b11e22`) | `TEST_CASES.md` ada; tiap domain PRD-01..08 punya kasus; kolom lengkap; cakupan/pengecualian eksplisit; tidak mengubah kode produk/harness |

### P1 — Domain fungsional (dashboard, POS, backend)

| ID | Pekerjaan | Pemilik | Acceptance |
|---|---|---|---|
| P1-1 | PRD-02 Tenant & User UI: list/search/filter/pagination tenant; create/edit/deactivate tenant; stats cards; tab Users; create/edit/deactivate user; role dropdown hanya ADMIN_TENANT/STAFF (link `/tenants*` sudah diperbaiki di `ce37bbc`) | fullstack (+ designer review) | Semua aksi UI memanggil API yang benar; error 400/401/403/404/409 tampil; tidak ada link mati; route manifest/link/web hijau |
| P1-2 | PRD-03 Restaurant & Menu UI: list/form/detail restoran, jastip override, list menu per kategori, filter/search, inline edit harga/ketersediaan/includeJastip, form menu, bulk import | fullstack (+ designer) | Restaurant/menu create/update/delete/override bekerja; validasi harga positif & kategori wajib; tenant scoping; link/web hijau |
| P1-3 | PRD-04 Rules UI: halaman global rules (SUPER_ADMIN) + tenant rules (ADMIN_TENANT) dengan preview calculator, editor tier, tombol Customize/kembali ke global | fullstack (+ designer) | Hanya SUPER_ADMIN bisa ubah global; tenant bisa inherit/custom; preview fee sesuai tipe `PER_UNIT`/`PER_MULTIPLE`/`PER_ORDER`/`TIERED`; override priority benar |
| P1-4 | PRD-05 Orders & Customers UI: list filter status/payment/tanggal/cari customer; detail order dengan breakdown fee/tax/ongkir; update status/payment; cancel; CRUD customer + riwayat order | fullstack (+ designer) | Order list/detail/status/payment/cancel bekerja; breakdown sama dengan preview API; customer CRUD + riwayat; error/tenant scoping benar |
| P1-5 | PRD-06 Analytics UI: halaman `/dashboard/analytics` dengan tab Penjualan, Menu Terlaris, Kategori, Restoran (SUPER_ADMIN), filter tanggal/periode/tenant, tabel/chart, **export CSV wajib di iterasi ini (K3)** | fullstack (+ designer) | Data sesuai endpoint analytics; tab Restoran hanya SUPER_ADMIN; export CSV berfungsi; empty state jujur; link/web hijau |
| P1-6 | PRD-08 Settings UI: 7 tab (Branding, Operasional, Jastip, POS, Notifikasi, Integrasi, Custom Fields), simpan per tab, peringatan unsaved changes, validasi field | fullstack (+ designer) | GET/PATCH `/api/settings` benar; STAFF tidak bisa akses; field sensitif tidak tampil sembarangan; link/web hijau |
| P1-7 | PRD-07 POS: pertahankan resolusi subdomain + redirect mismatch; persist cart/restoran di `localStorage`; search/filter + category tabs; receipt print; customer lookup phone→name; ekstraksi komponen lanjutan; **halaman `/pos/history` dan `/pos/settings` wajib di iterasi ini (K3, sesuai PRD-07 §4)** | fullstack (+ designer) | Cart & restoran bertahan setelah refresh; tidak ada kebocoran data antar tenant; alur preview→submit→receipt berjalan; halaman history/settings berfungsi sesuai PRD; tidak ada link mati |
| P1-8 | Lengkapi kontrak backend yang belum terverifikasi untuk PRD-02..08: error contract, validasi zod, `autoConfirmOrders`/prefix order number, analytics filter, settings merge/validasi | fullstack | Semua endpoint mengembalikan status 400/401/403/404/409 sesuai `AGENTS.md`; harness API + cek regresi hijau |

### P2 — Kualitas, design, dan penutupan

| ID | Pekerjaan | Pemilik | Acceptance |
|---|---|---|---|
| P2-1 | Mockup visual untuk layar yang belum ada di `design/mockups/` (menu, orders, analytics, settings, rules) dan indeks di `design/README.md` | designer | SVG statis valid, terindeks, `pnpm harness --only=design` hijau |
| P2-2 | Review komponen/story yang dipakai halaman baru; pastikan semua komponen diekspor dari `packages/ui/src/index.ts`, terdokumentasi di `UI_RULES.md`, punya `*.stories.tsx`, kontras AA | designer | `pnpm harness --only=design` hijau; tidak ada komponen tanpa story/export |
| P2-3 | Review kualitas + security pass (tenant scoping, passwordHash, JWT, CORS, input validation) | fullstack + pm/QA | Tidak ada temuan blocker; temuan diperbaiki atau dicatat dengan persetujuan |
| P2-4 | Sinkronisasi akhir dokumen produk + laporan status/risiko | pm | `STATUS.md` faktual bertanggal, PRD/QUICK_REFERENCE/PROJECT_PLAN konsisten dengan kode dan hasil harness |
| P2-5 | Gate akhir `pnpm harness` setelah edit terakhir | koordinator (rani) | Exit 0 semua layer; hasil dilaporkan ke Bos |
| P2-6 | Verifikasi implementasi/hasil harness terhadap `TEST_CASES.md`, catat status lulus/gagal/belum diuji + bukti, laporkan temuan ke rani/Bos (tanpa edit kode produk/harness) | pm / QA | Laporan verifikasi aktual; temuan punya ID test case + bukti (`file:line`/perintah/output); kegagalan diteruskan ke pemilik slice |

---

## 4. Pembagian Tugas per Worker

Write set dijaga terpisah agar aman dikerjakan paralel. Perubahan kontrak bersama (schema Prisma, `packages/auth`, bentuk API, URL route) dikerjakan **berurutan**, bukan paralel.

| Worker | Write set utama | Deliverable |
|---|---|---|
| **designer** | `DESIGN.md`, `apps/*/DESIGN.md`, `packages/ui/UI_RULES.md`, `packages/ui/src/design-system/tokens.ts`, `design/mockups/**`, `packages/ui/src/components/**` + stories | Mockup layar baru, komponen/story yang dibutuhkan halaman, verifikasi `pnpm harness --only=design`; tidak menyentuh logika bisnis/backend |
| **fullstack** | `apps/backend/src/**`, `apps/dashboard/src/**`, `apps/pos/src/**`, `packages/shared-types/**`, `packages/auth/src/**`, `packages/api-client/src/**` (kecuali `packages/ui` milik designer) | P0-2, P0-3, P1-1..P1-8, perbaikan temuan QA untuk kode produk; pastikan satu Prisma client bersama, scoping tenant, error contract, tanpa passwordHash; halaman dashboard/POS berfungsi, link/route konsisten, error state & empty state; lapor kebutuhan komponen ke designer |
| **pm / QA** | `PRD-01..08`, `PROJECT_PLAN.md`, `STATUS.md`, `QUICK_REFERENCE.md`, `WORK_PLAN.md`, `TEST_CASES.md`, laporan QA | P0-4 (dokumen), P0-6, P0-7, P2-4, P2-6; jaga scope, prioritas, acceptance criteria, status faktual; susun & jaga test case kontrak; verifikasi implementasi/hasil harness terhadap test case dan laporkan temuan; tidak mengubah `apps/**`, `packages/**`, `scripts/harness/**`, dokumen design, atau kode produk lain |

Catatan kepemilikan:

- Worker aktif hanya **designer**, **pm / QA**, dan **fullstack**; `backend`/`frontend` digabung ke fullstack, `jastip` dihapus (worktree `jastip` sudah dihapus, commit `ce37bbc` ada di `feature/fullstack` dan `origin/feature/jastip`).
- `packages/ui` adalah milik designer; fullstack memakai komponen yang sudah ada dan mengajukan kebutuhan baru ke designer.
- `packages/api-client` dan `packages/auth` adalah kontrak bersama; fullstack mengubahnya secara berurutan dan memberi tahu designer bila memengaruhi UI.
- `scripts/harness/**` dan `AGENTS.md` saat ini hijau (`pnpm harness` 97/0/0, laporan Rani); perubahan hanya bila diperlukan untuk cek regresi dan dikoordinasikan dengan rani/Bos.
- Gate akhir, integrasi branch, dan permintaan izin ship dijalankan koordinator (rani); bukan worker.
- `README.md` belum tercantum di scope dokumen pm pada `.omp/agents/product-manager.md`; usulan perbaikannya dilaporkan ke rani/Bos untuk diputuskan pemiliknya.

---

## 5. Urutan dan Ketergantungan

```mermaid
flowchart TD
  A[P0-1 SELESAI ce37bbc] --> B[P0-5 SELESAI: harness 97/0/0]
  A --> C[P0-2/P0-3 fullstack: audit RBAC, scoping, JWT_SECRET]
  D[P0-4 kode SELESAI ce37bbc; dokumen tunggu K1] --> E[P1-1 Tenant/User UI di /tenants]
  D --> F[P1-2..P1-6 halaman dashboard baru]
  G[P2-1/P2-2 designer: mockup + komponen] --> F
  G --> H[P1-7 POS polish fullstack]
  C --> I[P2-3 review + security]
  B --> F
  B --> H
  E --> I
  F --> I
  H --> I
  I --> J[P2-4 sinkron dokumen pm/QA]
  J --> K[P2-5 pnpm harness final]
  K --> L[Ship hanya dengan izin Bos]
```

Urutan praktis:

1. **Fase 0 — Kontrak & blocker**: P0-1, P0-4 (kode), P0-5, dan P0-7 sudah selesai (`ce37bbc` harness 97/0/0; test case di `8b11e22`). Sisa blocker: P0-2 (audit RBAC/scoping) dan P0-3 (`JWT_SECRET`); P0-6 dokumen disinkronkan dengan K1/K2 yang sudah dikonfirmasi. **K1-K5 sudah diputuskan Bos (2026-12-30), lihat §8.** Designer menyiapkan mockup/komponen yang tidak bergantung backend.
2. **Fase 1 — Harness dasar**: sudah hijau di `ce37bbc` (build 7, links 4, web 4, api 63, design 19 — laporan Rani); pertahankan tiap slice.
3. **Fase 2 — Dashboard domain**: fullstack mengerjakan P1-1 sampai P1-6 per domain setelah route dan API stabil; designer merilis komponen/mockup yang dibutuhkan; fullstack menyelesaikan P1-8 untuk endpoint yang dipakai.
4. **Fase 3 — POS**: P1-7 (fullstack) paralel dengan dashboard selama write set `apps/pos` terpisah dan kontrak API tidak berubah.
5. **Fase 4 — Penutupan**: review/security P2-3, sinkron dokumen P2-4 (pm/QA), gate `pnpm harness` penuh P2-5 (koordinator). Push/merge/deploy/migrasi hanya dengan izin Bos.

Aturan ketergantungan:

- Jangan mulai halaman yang memanggil endpoint yang kontraknya masih diubah.
- Perubahan `schema.prisma`, `@jastip/auth`, izin RBAC, bentuk response API, dan URL route = **sequential**; satu pemilik pada satu waktu.
- Fullstack tidak menunggu backend terpisah untuk halaman yang bisa memakai hook/API yang sudah ada; mock data tidak boleh masuk produksi.
- `TEST_CASES.md` (P0-7) sudah ada; verifikasi QA (P2-6) dijalankan setelah instruksi Bos dan setiap slice selesai, lalu final setelah P2-5.
- `ce37bbc` sudah di-push ke `origin/feature/jastip` tetapi belum di-merge ke `main`; integrasi ke `main` menunggu keputusan K4/Bos.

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
| Konvensi route dashboard bertentangan (PRD `/dashboard/tenants` vs kode `/tenants`) | Link 404, harness links/web merah, pekerjaan fullstack salah arah | Kode di `ce37bbc` sudah mengikuti `AGENTS.md` invariant 6 + mockup (`/tenants*`) dan links/web hijau; dokumen PRD-02 menunggu K1 |
| Perubahan kontrak bersama dikerjakan paralel | Konflik merge, tipe/harness pecah | Schema, auth, RBAC, response API, URL = sequential; satu pemilik; rebase sebelum mulai slice |
| Regresi API setelah harness hijau (97/0/0 di `ce37bbc`) | Bug API kembali muncul; halaman dashboard/POS rusak | Pertahankan `--only=api` hijau tiap slice; tambah cek regresi untuk fix; eksekusi test case QA (XC-04) setelah instruksi Bos |
| SQLite harness tidak menguji perilaku Postgres (`mode: 'insensitive'`, raw SQL) | Bug hanya muncul di Neon | Test harness bebas Postgres-only; verifikasi Postgres nyata terpisah hanya setelah izin Bos |
| ID `Restaurant`/`MenuItem` dan create path | Create gagal bila id tidak disuplai atau seed IDs berubah | `ce37bbc` sudah menambahkan `@default(cuid())` pada `Restaurant.id`/`MenuItem.id`; verifikasi REST-02/MENU-03 dan pastikan seed `rest1..rest19`/`m1..m279` tetap valid |
| `JWT_SECRET` fallback dev terbawa ke produksi | Keamanan token lemah | P0-3 wajib gagal start di produksi tanpa env; review security P2-3 |
| Matriks izin PRD-01 vs kode tidak sinkron | Implementation/QA salah asumsi izin | PM/QA perbarui matriks; fullstack verifikasi guard per action lewat harness |
| Dokumen produk sudah drift (README/PROJECT_PLAN/QUICK_REFERENCE) | Onboarding/deploy salah | P0-6 dan P2-4 sinkron di milestone; jangan klaim tanpa cek kode |
| Cakupan 8 domain terlalu besar untuk satu gelombang | Selesai setengah, scope melebar | Kerjakan per domain vertikal (UI+API+check+doc), prioritas P0→P1; jangan parallelisasi kontrak; minta keputusan Bos untuk fitur di luar PRD |
| Aksi ship/migrasi tanpa izin | Pelanggaran aturan Bos | Semua push/PR/merge/deploy/migrasi menunggu izin eksplisit Bos; tracker `--decision` untuk hal yang butuh keputusan |
| PM/QA tidak sengaja mengubah kode produk/harness saat verifikasi | Konflik write set, melanggar batas peran | PM/QA hanya menulis dokumen produk + `TEST_CASES.md`/laporan; perbaikan temuan diteruskan ke fullstack/designer |

---

## 8. Keputusan Bos (disetujui 2026-12-30)

| # | Keputusan | Status / Tindak lanjut |
|---|---|---|
| K1 | Route kanonik: `/tenants*` untuk tenant/user; `/dashboard/*` untuk domain lain | **Disetujui.** Kode `ce37bbc` sudah mengikuti; PRD-02 dan dokumen produk disinkronkan di P0-6 |
| K2 | `README.md` di-assign ke pm | **Disetujui.** `README.md` masuk write set pm/QA dan disinkronkan di P0-6 |
| K3 | Export CSV analytics + halaman `/pos/history` dan `/pos/settings` ikut PRD di iterasi ini | **Disetujui.** P1-5 wajib export CSV; P1-7 wajib halaman history & settings sesuai PRD-07 §4 |
| K4 | Merge `feature/jastip` setelah API hijau | **Disetujui.** Status aktual: `ce37bbc` sudah di-push ke `origin/feature/jastip`, harness 97/0/0 (laporan Rani), worktree `jastip` sudah dihapus, tersedia di `feature/fullstack`; **belum di-merge ke `main`** (`origin/main` @ `2439063`). Merge ke `main` dijalankan koordinator/Bos setelah izin aksi ship. |
| K5 | Perbaikan produksi (JWT_SECRET, migrasi DB) terpisah | **Disetujui:** cek kode + harness dulu; deploy/migrasi nanti dengan izin eksplisit Bos |

---

## 9. SDLC — Alur Kerja Wajib

Semua pekerjaan mengikuti alur SDLC berikut; tidak ada tahap yang dilewati tanpa persetujuan eksplisit Bos. Gate harus terpenuhi sebelum lanjut ke tahap berikutnya.

| Tahap | Pemilik | Artefak / Aktivitas | Gate keluar |
|---|---|---|---|
| **1. Requirements & Planning** | PM (PM/QA) | `PRD-01..08`, acceptance criteria, `TEST_CASES.md`, `WORK_PLAN.md` (prioritas, scope, pembagian tugas) | **Persetujuan Bos untuk scope/rencana**; acceptance criteria dan test case kontrak terdokumentasi |
| **2. Design** | designer | `DESIGN.md` v2.1, `UI_RULES.md`, mockup `design/mockups/**`, komponen/story `packages/ui/**`; review desain terhadap PRD | `pnpm harness --only=design` hijau + **review PM** terhadap PRD; tidak mengubah logika bisnis/backend |
| **3. Implementation** | fullstack | Kode sesuai PRD + desain di branch `feature/fullstack`; commit lokal; cek terfokus pada layer terkait (typecheck/build/API/links/web) | Layer harness terkait hijau; tidak ada perubahan kontrak bersama yang belum disepakati; laporan slice ke koordinator |
| **4. Testing & QA** | PM/QA + fullstack | Eksekusi `TEST_CASES.md` terhadap implementasi/commit; catat status **lulus / gagal / terblokir / belum diuji** + bukti (perintah/output/`file:line`); traceability **PRD/AC → test case ID → commit → hasil QA**; bug dikembalikan ke fullstack dan ditambah cek regresi | Laporan QA aktual; semua temuan blocker punya pemilik dan status; bug fix diverifikasi ulang + regresi |
| **5. Review & Release** | Rani (integrasi) + fullstack/QA | Review kode/security, integrasi branch, sinkronisasi dokumen (`PRD`, `STATUS`, `PROJECT_PLAN`, `QUICK_REFERENCE`, `README`, `WORK_PLAN`, `TEST_CASES`, laporan QA) | Gate akhir **`pnpm harness` penuh hijau + QA lulus + docs sinkron**; **push/PR/merge/deploy hanya setelah izin eksplisit Bos** (satu izin per aksi) |
| **6. Maintenance** | Rani/fullstack (sesuai izin Bos) | Cek pasca-deploy (health check, smoke produksi, catat limit/known issues di `STATUS.md`) | Hasil cek pasca-deploy dilaporkan; regresi produksi masuk kembali ke tahap 1/3 dengan izin Bos untuk tindakan produksi |

### Aturan traceability dan bukti QA

- Setiap acceptance criteria PRD harus punya minimal satu test case ID di `TEST_CASES.md`.
- Laporan QA mencatat untuk setiap test case: ID, status, commit yang diuji, bukti yang dapat direproduksi, dan temuan bila gagal/terblokir.
- Bug yang ditemukan QA tidak diperbaiki oleh PM/QA; bug dikembalikan ke fullstack (atau designer untuk isu desain), lalu diverifikasi ulang dengan test case yang sama + cek regresi di harness.
- Tahap tidak boleh diklaim selesai hanya dari laporan verbal; gunakan output harness/test/observasi aktual atau tandai `belum diuji`/`terblokir` dengan alasan.
- Perubahan scope, prioritas, atau keputusan desain yang memengaruhi acceptance criteria harus melewati tahap 1 (persetujuan Bos) sebelum implementasi.
