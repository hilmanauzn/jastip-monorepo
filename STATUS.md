# STATUS — Jastip Monorepo

**Tanggal**: 2026-12-30  
**Fase**: Finalisasi PRD konsep baru, menunggu review final Bos  
**Branch kerja**: `feature/pm` (commit lokal, belum di-push)

## Ringkasan Fase

Konsep produk lama (multi-tenant POS resto) sudah diganti dengan konsep baru:
platform multi-tenant white-label jastip makanan viral Bandung. Platform bukan
marketplace. Setiap Admin Jastiper punya tenant, domain, dan storefront sendiri.
Pembayaran memakai QRIS statis tenant dengan verifikasi manual. Sistem membuat
receipt dan nomor resi setelah verifikasi. Pelaksana order adalah Admin Jastiper
sendiri atau Re-Jastiper.

## Dokumen Baru (Aktif)

| Dokumen | Status |
|---|---|
| `PRD.md` | Final v2.0, menunggu review final Bos |
| `docs/DATA_MODEL.md` | Final v2.0, menunggu review final Bos |
| `docs/API.md` | Final v2.0, menunggu review final Bos |
| `docs/PAGES.md` | Final v2.0, menunggu review final Bos |
| `STATUS.md` | Diperbarui untuk konsep baru |
| `QUICK_REFERENCE.md` | Diperbarui untuk konsep baru |
| `README.md` | Diperbarui untuk konsep baru |

## Dokumen Lama (USANG)

Diberi banner USANG dan tidak berlaku lagi:

- `PRD-01-auth-rbac.md` sampai `PRD-08-settings.md`
- `WORK_PLAN.md`
- `TEST_CASES.md`
- `PROJECT_PLAN.md`

Dokumen desain berikut masih konsep lama dan perlu direset designer. PM tidak
mengubah dokumen desain:

- `DESIGN.md`
- `apps/dashboard/DESIGN.md`, `apps/pos/DESIGN.md`
- `packages/ui/UI_RULES.md`
- `design/mockups/**`, `design/README.md`

## Status Kode

Kode di repo masih implementasi konsep lama POS resto. Belum ada perubahan kode
pada reset PRD ini.

- Prisma schema masih memuat `Restaurant`, `JastipRuleGlobal`, `JastipRuleTenant`,
  `JastipRuleTier`, `Settings`, order resto, dan role `ADMIN_TENANT`/`STAFF`.
- `apps/backend` masih memakai route dan domain lama.
- `apps/dashboard` masih halaman tenant/user konsep lama.
- `apps/pos` masih halaman POS staff.
- Seed masih data resto lama (`admin@demo.com`, 19 restoran, 279 menu).
- `scripts/harness/**` masih memeriksa kontrak lama.

Reset kode, schema, seed, dan harness dilakukan setelah PRD disetujui.

## Verifikasi

- Task ini hanya dokumentasi produk dan rancangan.
- Tidak ada build, test aplikasi, atau `pnpm harness` yang dijalankan karena kode
  belum direset dan harness masih memeriksa konsep lama.
- Pemeriksaan yang dilakukan: tautan dokumen internal, konsistensi istilah,
  kelengkapan 13 keputusan Bos, dan larangan istilah lama.

## Keputusan yang Sudah Dijawab Bos

- **Fee jastip (2026-12-30)**: flat Rupiah per unit quantity, satu nilai per tenant.
  Harga asli menu dan fee jastip ditampilkan terpisah.
- **Tracking HP (2026-12-30)**: cocokkan nomor HP yang dinormalisasi ke `+62`
  tanpa OTP. Rate limit wajib. OTP WhatsApp masuk fitur lanjutan.
- **Receipt (2026-12-30)**: output gambar (PNG), bukan PDF. Render server-side
  HTML ke PNG dari komponen/template receipt repo; detail package render dipilih
  saat implementasi.
- **Membership Re-Jastiper (2026-12-30)**: Admin Jastiper boleh
  mengundang/mendaftarkan Re-Jastiper ke tenantnya. Super Admin tetap mengelola
  seluruh akun dan membership.
- **Bukti pembelian (2026-12-30)**: gambar bukti pembelian tampil di tracking
  customer dengan peringatan privasi.

## Keputusan yang Dibutuhkan dari Bos

Tidak ada. Semua pertanyaan PRD sudah dijawab (2026-12-30).

## Langkah Berikutnya

1. Bos review final PRD dan dokumen turunan.
2. Designer mereset design system dan mockup untuk konsep baru.
3. Programmer dan fullstack mereset schema Prisma, backend, backoffice, dan
   storefront sesuai PRD.
4. Harness-verifier menulis ulang cek untuk kontrak baru.
5. PM/QA menyusun test case final setelah PRD dan desain disetujui.

## Riwayat

Riwayat status lama (migrasi Fly.io ke Render/Neon dan UI POS resto) sudah tidak
berlaku untuk konsep produk. Riwayat lengkap ada di git history.

Dokumen ini dibuat oleh pm / QA.
