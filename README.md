# Jastip Monorepo

> **Konsep produk di-reset pada 2026-12-30.**
> Produk adalah platform multi-tenant white-label jastip makanan viral Bandung,
> bukan marketplace dan bukan POS resto multi-tenant. Dokumen baru mulai dari
> [`PRD.md`](PRD.md). Requirement di PRD baru meng-override dokumen lama.

## Dokumen Produk

| Dokumen | Isi |
|---|---|
| [`PRD.md`](PRD.md) | Ringkasan konsep, peran, user story, alur, status, permission matrix, MVP, risiko, rekomendasi teknologi, peta dokumen |
| [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) | Struktur data lengkap, relasi, unique constraint, aturan isolasi tenant |
| [`docs/API.md`](docs/API.md) | Rancangan API utama, tenant resolution, kontrak error |
| [`docs/PAGES.md`](docs/PAGES.md) | Rancangan halaman dan dashboard per role (mobile-first) |
| [`TEST_CASES.md`](TEST_CASES.md) | Test case konsep baru: 102 TC, 9 domain, pemetaan user story, status order, API, UI, isolasi tenant, desain/tema |
| [`qa/README.md`](qa/README.md) | Panduan QA E2E Playwright dan exploratory testing; tidak mengubah kode produk/harness |
| [`STATUS.md`](STATUS.md) | Status faktual proyek dan langkah berikutnya |
| [`QUICK_REFERENCE.md`](QUICK_REFERENCE.md) | Ringkasan istilah, status order, dan tautan dokumen |

Dokumen dan artefak konsep lama POS resto (PRD lama, rencana kerja, test case lama,
rencana proyek, dokumen desain, UI rules, dan mockup) sudah dihapus dari branch ini
pada 2026-12-30. Desain dan mockup baru disusun setelah PRD disetujui.

## Status Kode Saat Ini

Kode di repo ini **masih implementasi konsep lama POS resto**. Model Prisma lama
(`Restaurant`, `JastipRuleGlobal`, `JastipRuleTenant`, `JastipRuleTier`, order
resto), role lama (`ADMIN_TENANT`, `STAFF`), halaman POS, seed lama, dan harness
lama belum direset. Jangan menganggap kode atau seed lama sebagai kebenaran produk
baru.

Rencana reset dijelaskan di `PRD.md` §12:

- Backend Express, Prisma, dan PostgreSQL tetap dipakai. Schema dan route direset.
- `apps/dashboard` menjadi backoffice multi-role: Super Admin, Admin Jastiper,
  Re-Jastiper.
- `apps/pos` diganti menjadi `apps/storefront` untuk customer.
- `packages/shared-types`, `packages/auth`, `packages/api-client`, dan `packages/ui`
  tetap dipakai dengan kontrak baru.

## Struktur Repo

```
apps/
  backend/          # Express API server
  dashboard/        # Next.js backoffice (akan menjadi multi-role)
  pos/              # Next.js POS lama (akan diganti storefront customer)
packages/
  shared-types/     # Prisma schema, tipe, seed
  ui/               # Komponen UI dan Storybook
  api-client/       # API client dan React Query hooks
  auth/             # JWT, bcrypt, RBAC
  config/           # Konfigurasi bersama
scripts/
  harness/          # Harness verifikasi repo
docs/               # Dokumen rancangan konsep baru
```

## Perintah Umum

```bash
pnpm install --frozen-lockfile
pnpm harness
pnpm dev
pnpm --filter @jastip/shared-types db:generate
pnpm --filter @jastip/shared-types db:push
pnpm --filter @jastip/shared-types db:seed
```

Catatan: `pnpm harness` saat ini masih memeriksa implementasi konsep lama. Harness
harus diperbarui bersama reset kode.

## Aturan Dokumen

1. `PRD.md` dan dokumen turunannya adalah sumber kebenaran produk baru.
2. Dokumen bertanda USANG hanya arsip. Jangan menambah requirement baru di sana.
3. Setiap perubahan konsep yang memengaruhi scope, data model, API, atau izin
   wajib memperbarui PRD dan dokumen turunannya.
4. Spesifikasi visual baru disusun designer setelah PRD disetujui.

Lihat juga [`AGENTS.md`](AGENTS.md) untuk aturan kerja repo.
