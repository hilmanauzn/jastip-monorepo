# Rencana & Status — Laporan `/admin/reports` dan Dark Mode MVP

**Status**: Terintegrasi dengan cabang designer (NOTA v3.1, token light+dark,
mockup `/admin/reports` + dark) dan PM v2.1. Backend/API `GET /api/admin/reports/summary`
dan halaman `/admin/reports` sudah jalan; dark mode storefront + backoffice sudah
terpasang (toggle, persist localStorage, `data-theme`, tanpa flash, font lokal).
Tahap ini selesai; sisa uji manual PM/QA.  
**Tanggal**: 2026-12-30  
**Dokumen acuan**: PRD v2.1 (D-01, D-03, D-04, D-06, D-09), `docs/API.md` §5.5,
`docs/DATA_MODEL.md` §3.19, `docs/PAGES.md` §1.1, §4.8, `TEST_CASES.md` ADM-17/18, UI-02/03.

---

## 1. Backend/API Laporan `/admin/reports` (sudah jalan)

Implementasi: `apps/backend/src/routes/admin-reports.ts`, di-mount pada
`/api/admin/reports`; permission `report:read` ada di `packages/auth`
(hanya `ADMIN_JASTIPER`). Route `GET /api/admin/reports/summary`.

Aturan yang diterapkan sesuai `docs/API.md` §5.5:

- Hanya membership `ADMIN_JASTIPER` aktif di tenant dari token. Re-Jastiper dan
  Super Admin → `403`. Query/body `tenantId` diabaikan.
- `from` dan `to` opsional `YYYY-MM-DD`, default 30 hari terakhir termasuk hari
  ini, zona `Asia/Jakarta`, batas inklusif; format salah atau `from > to` → `400`.
- Semua angka dari order dengan `created_at` dalam rentang milik tenant aktif.
- Response `data`:
  - `range { from, to, timezone: "Asia/Jakarta" }`
  - `orders { total, byStatus (7 kode status, nol untuk kosong),
    completedGrandTotal, completedJastipTotal }`
  - `rejastipers[] { userId, name, completedOrders, activeOrders, lastActiveAt }`:
    semua membership `RE_JASTIPER` `ACTIVE` di tenant (termasuk nol), diurutkan
    `completedOrders` menurun lalu nama menaik. `completedOrders` = order unik
    `COMPLETED` di rentang yang punya assignment ke user; `activeOrders` = order
    unik non-terminal di rentang dengan assignment `ACTIVE` ke user;
    `lastActiveAt` = waktu aktivitas assignment terakhir user pada order di
    rentang.
  - `self { completedOrders, activeOrders, lastActiveAt }` dengan definisi sama
    untuk assignment `source = SELF` milik Admin Jastiper yang login.
- Tidak mengembalikan PII customer (`customer_name`, `customer_phone`,
  `customer_id`), item menu, Toko, tren, atau file ekspor. Tidak ada endpoint
  laporan per menu/Toko/tren/ekspor di MVP (D-09). Root `/api/admin/reports` dan
  `/export` tidak ada (`404`).
- Query memakai `prisma` select + agregasi aplikasi (kompatibel SQLite harness),
  tanpa N+1 per Re-Jastiper, tanpa tabel/migrasi baru.

Verifikasi harness (`scripts/harness/layers/api.mjs`): ringkasan status + total
nilai selesai, urutan & angka Re-Jastiper + `self`, isolasi tenant lain (nol),
RBAC Re-Jastiper/Super Admin `403`, tanggal invalid/`from > to` `400`, tanpa
PII/ekstra, root/export `404`.

### Sisa setelah SHA designer/PM untuk UI

- Buat halaman `/admin/reports` di `apps/dashboard` mengikuti `docs/PAGES.md`
  §4.8 dan mockup designer:
  - filter `Dari`/`Sampai` + **Terapkan** (default 30 hari, WIB);
  - ringkasan 7 status + total order + nilai order selesai + total fee jastip
    selesai;
  - tabel **Performa Re-Jastiper** (nama, selesai, aktif, terakhir aktif) dan
    baris Admin `SELF` opsional;
  - tautan **Daftar order** ke `/admin/orders`;
  - state kosong/loading/error jelas, validasi `from > to`;
  - tidak ada filter Toko/menu terlaris/ekspor di MVP.
- Pakai `adminApi.getReportSummary({from,to})` dan hook `useAdminReports`
  (sudah tersedia di `packages/api-client`).
- Tambah route `/admin/reports` di sidebar desktop + mobile sheet "Lainnya"
  (setelah designer memberi struktur navigasi NOTA) dan pastikan harness
  links/web mencakupnya.
- Samakan bila PM mengubah nama field setelah mockup (kontrak saat ini sesuai
  `docs/API.md` v2.1).

---

## 2. Rencana Implementasi Dark Mode (menunggu token designer)

**Belum mengubah token/CSS/tema.** `apps/*/src/app/globals.css` dan
`packages/ui/src/design-system/tokens.ts` dibiarkan sampai designer mengirim
token NOTA light+dark dan mockup (termasuk `/admin/reports`).

Acuan requirement: PRD v2.1 D-03/D-04/D-06, §8.5; `docs/PAGES.md` §1.1; `TEST_CASES.md`
UI-02/UI-03/SF-17.

Langkah setelah SHA designer:

1. **Token NOTA light + dark (dari designer)**
   - Terapkan `data-surface="storefront"` dan `data-surface="backoffice"`.
   - Nama token semantik sama di light/dark: `--surface-bg`, `--surface-card`,
     `--surface-subtle`, `--surface-border`, `--surface-border-control`,
     `--text-primary`, `--text-secondary`, `--text-muted`, `--text-placeholder`,
     `--accent`, `--accent-hover`, `--accent-contrast`, `--accent-soft`,
     `--accent-ink`, `--focus-ring`, `--nav-bg`, `--nav-border`, `--status-*`,
     token sidebar.
   - Token dark adalah lapisan terpisah (bukan invert light); receipt PNG dan
     preview receipt tetap template terang 720px.
   - `resolveTenantBrand()`: simpan `primary_color` mentah; turunkan
     `--tenant-brand-solid`, `--tenant-brand-hover`, `--tenant-brand-soft`,
     `--tenant-brand-ink` yang lolos AA di terang dan gelap (bukan asumsi).
   - Sinkronkan `packages/ui/src/design-system/tokens.ts`, dokumen desain, dan
     Storybook sesuai versi/tanggal designer.

2. **Mekanisme tema**
   - `<html data-theme="light|dark">` + `color-scheme: light|dark` wajib disetel;
     Tailwind class/attribute strategy mengikuti implementasi designer.
   - Tema awal mengikuti `prefers-color-scheme` bila belum ada pilihan; toggle
     manual di header/akun storefront dan topbar backoffice (touch target ≥48px,
     `aria-label`, ikon + teks/status jelas).
   - Simpan pilihan di `localStorage` (mis. `jastip-theme`); terapkan sebelum
     paint lewat inline script di `<head>` agar tidak flash (perhatikan
     `suppressHydrationWarning`), dukung perubahan preferensi sistem saat belum
     ada pilihan manual.
   - Toggle tidak mengubah data order/receipt; gambar menu, QRIS, bukti bayar,
     bukti pembelian tidak difilter warna (QRIS tetap di permukaan terang agar
     terbaca).

3. **Halaman & komponen**
   - Audit semua halaman storefront (katalog, keranjang, checkout, order,
     tracking, akun) dan backoffice (login, select-tenant, admin, rejastiper,
     super-admin, termasuk `/admin/reports` baru) agar memakai token semantik
     NOTA dan status teks + ikon (bukan warna saja).
   - Periksa state hover/active/focus/disabled, border kontrol ≥3:1, focus ring
     ≥3:1 terhadap latar di kedua tema; komponen `packages/ui` + stories ikut
     diperbarui bila diperlukan.

4. **Verifikasi**
   - Perbarui layer `design` harness untuk memeriksa pasangan kontras AA di
     blok light **dan** dark (teks ≥4.5:1, teks besar ≥3:1, border kontrol dan
     focus ring ≥3:1), token NOTA, serta mockup `/admin/reports` + state dark.
   - Jalankan `pnpm harness` penuh (build, links, web, api, design) dan uji
     browser: `prefers-color-scheme` terang/gelap, toggle, reload tanpa flash,
     persistensi localStorage, 390px & 1280px, semua route utama di kedua tema.
   - Perbarui status/laporan ke tracker setelah lolos.

---

## 3. Batasan & Risiko

- Jangan mengubah `docs/PRD.md`, `docs/API.md`, `docs/PAGES.md`,
  `docs/DATA_MODEL.md`, `DESIGN.md`, mockup, atau token desain sebelum designer
  selesai; koordinasi lewat tracker/rani.
- UI `/admin/reports` dan dark mode sudah di-merge dari `feature/designer`
  (`a4f99c7`) dan dibangun di `apps/dashboard` / `apps/storefront`; token NOTA
  diimpor dari `packages/ui/src/design-system/tokens.css`.
- Laporan memakai agregasi aplikasi dalam rentang tanggal (kompatibel PostgreSQL
  dan SQLite harness); bila volume order MVP membesar, optimasi query lanjutan
  bisa dipertimbangkan tanpa mengubah kontrak API.
