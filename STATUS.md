# STATUS — Jastip Monorepo

**Tanggal**: 2026-12-30  
**Fase**: PRD v2.1 disetujui; test case dan skrip QA E2E/exploratory siap; menunggu integrasi untuk eksekusi
**Branch kerja**: `feature/pm` (commit lokal, belum di-push)

## Ringkasan Fase

Konsep produk lama (multi-tenant POS resto) sudah diganti dengan konsep baru:
platform multi-tenant white-label jastip makanan viral Bandung. Platform bukan
marketplace. Setiap Admin Jastiper punya tenant, domain, dan storefront sendiri.
Pembayaran memakai QRIS statis tenant dengan verifikasi manual. Sistem membuat
receipt dan nomor resi setelah verifikasi. Pelaksana order adalah Admin Jastiper
sendiri atau Re-Jastiper.

PRD v2.1 sudah disetujui Bos. Desain NOTA dan asumsi D-02..D-09 disetujui;
D-01 `/admin/reports` masuk MVP dan D-03 dark mode wajib di MVP. PM sudah
menyusun `TEST_CASES.md` konsep baru dari PRD v2.1 dan dokumen turunan: 102 test
case dalam 9 domain, mencakup semua user story MVP, status order, API, halaman,
isolasi tenant, desain NOTA, dark mode, laporan, dan build/harness.

## Dokumen Baru (Aktif)

| Dokumen | Status |
|---|---|
| `PRD.md` | Final v2.1, disetujui Bos |
| `docs/DATA_MODEL.md` | Final v2.1, disetujui Bos |
| `docs/API.md` | Final v2.1, dimasukkan laporan Admin (`/admin/reports`) |
| `docs/PAGES.md` | Final v2.1, dimasukkan route `/admin/reports` dan requirement dark mode |
| `TEST_CASES.md` | Final v2.0, 102 test case konsep baru (belum dieksekusi) |
| `qa/EXPLORATORY_CHECKLIST.md` | Siap: 8 charter exploratory, gate blocker, format temuan |
| `qa/e2e/` | Siap: 8 spec Playwright, 28 test, runner terisolasi dari kode produk/harness |
| `STATUS.md` | Diperbarui untuk konsep baru |
| `QUICK_REFERENCE.md` | Diperbarui untuk konsep baru |
| `README.md` | Diperbarui untuk konsep baru |

## Dokumen Lama (Dihapus)

Seluruh dokumen dan artefak konsep lama POS resto sudah dihapus dari branch
`feature/pm` pada 2026-12-30 sesuai instruksi Bos: PRD lama, rencana kerja, test
case lama, rencana proyek, dokumen desain, UI rules, dan mockup lama. Desain baru
menjadi tugas designer setelah PRD disetujui.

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

Designer dan fullstack sudah aktif paralel dari baseline `feature/pm` `e3673a5`.
Branch `feature/pm` tetap hanya dokumen produk dan QA; kode aplikasi belum
berubah di branch ini. Reset kode, schema, seed, dan harness dilakukan oleh
fullstack/backend/frontend dan diverifikasi lewat harness baru.

## Verifikasi

- Task ini hanya dokumentasi produk dan rancangan.
- Tidak ada build, test aplikasi, atau `pnpm harness` yang dijalankan karena kode
  belum direset dan harness masih memeriksa konsep lama.
- Pemeriksaan yang dilakukan: tautan dokumen internal, konsistensi istilah,
  kelengkapan 13 keputusan Bos, keputusan desain D-01..D-09, rute `/admin/reports`
  di PAGES/API, requirement dark mode, dan larangan istilah lama.
- `TEST_CASES.md` divalidasi struktur: 102 ID unik, 6 kolom per baris, cakupan
  domain AUTH/TNT/SF/ADM/RJ/SA/UI/XC/BLD, dan pemetaan user story/desain. Test
  case belum dieksekusi karena implementasi dan pembaruan desain belum tersedia
  di branch ini.
- Aset QA E2E divalidasi lokal: semua file `.mjs` lolos `node --check`;
  `qa/e2e/run.sh --list` mendaftar 28 test dalam 8 spec; smoke launch Chromium
  Playwright berhasil. Belum dijalankan terhadap aplikasi karena app konsep baru
  belum terintegrasi/berjalan di branch ini.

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
- **Desain NOTA (2026-12-30, i13)**: desain NOTA, token/mockup, dan asumsi D-02
  serta D-04 sampai D-09 disetujui sebagai dasar implementasi.
- **Laporan `/admin/reports` (2026-12-30, i14)**: D-01 masuk MVP; AJ-17 pindah ke
  Wajib MVP. Scope MVP mengikuti D-09: ringkasan order per status dan per
  Re-Jastiper, tanpa per menu/Toko/tren/ekspor.
- **Dark mode (2026-12-30, i15)**: D-03 wajib di MVP untuk storefront dan
  backoffice dengan token gelap terpisah, toggle, persistensi, tanpa flash, dan
  kontras AA. Receipt PNG tetap template terang 720px.

## Keputusan yang Dibutuhkan dari Bos

Tidak ada. Semua pertanyaan produk sudah dijawab (2026-12-30).

## Langkah Berikutnya

1. Designer memperbarui token/mockup NOTA untuk dark mode dan `/admin/reports`
   (branch designer).
2. Fullstack/backend/frontend mereset schema Prisma, backend, backoffice, dan
   storefront sesuai PRD v2.1.
3. QA menjalankan `qa/e2e/run.sh` dan charter `qa/EXPLORATORY_CHECKLIST.md`
   setelah slice implementasi dan pembaruan desain/token terintegrasi, lalu
   melaporkan lulus/gagal/belum diuji/terblokir beserta bukti.
4. Harness-verifier menulis ulang cek untuk kontrak baru.
5. Implementasi diverifikasi dengan harness baru setelah slice tersedia.

## Riwayat

Riwayat status lama (migrasi Fly.io ke Render/Neon dan UI POS resto) sudah tidak
berlaku untuk konsep produk. Riwayat lengkap ada di git history.

Dokumen ini dibuat oleh pm / QA.
