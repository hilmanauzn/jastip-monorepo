# QA — Playwright E2E dan Exploratory Testing

Folder ini berisi aset QA untuk konsep baru platform jastip multi-tenant
white-label. Folder ini **tidak mengubah kode produk, desain, maupun harness**.
Sumber kontrak: `PRD.md` v2.1, `docs/*.md`, `TEST_CASES.md`, dan keputusan desain
D-01..D-09.

## Isi Folder

| Path | Isi |
|---|---|
| `qa/EXPLORATORY_CHECKLIST.md` | Charter exploratory manual per role, dark mode/aksesibilitas, keamanan/isolasi, format laporan temuan, gate blocker |
| `qa/e2e/playwright.config.mjs` | Konfigurasi Playwright Test, reporter list/HTML/JSON, artifact on failure |
| `qa/e2e/.env.example` | Contoh environment variable URL dan akun uji |
| `qa/e2e/run.sh` | Wrapper menjalankan Playwright dari worktree tanpa modifikasi `package.json` atau harness |
| `qa/e2e/lib/env.mjs` | Pembacaan environment dan helper URL |
| `qa/e2e/lib/helpers.mjs` | Helper login, pilih tenant, screenshot evidence, cek overflow, kontras token, unduh receipt PNG |
| `qa/e2e/specs/` | Skenario E2E per area: smoke, auth/RBAC, alur order, laporan Admin, pool Re-Jastiper, Super Admin, tema/aksesibilitas, API smoke |
| `qa/reports/` | Output test (HTML, JSON, screenshot, video, trace). Diabaikan git; jangan commit |

## Menjalankan E2E

1. Pastikan aplikasi konsep baru sudah terintegrasi dan berjalan (storefront,
   backoffice, API) serta seed/fixture uji tersedia.
2. Salin environment contoh:

```bash
cp qa/e2e/.env.example qa/e2e/.env
# edit URL, slug tenant, dan akun uji
```

3. Jalankan:

```bash
./qa/e2e/run.sh                 # semua spec
./qa/e2e/run.sh --list          # daftar test tanpa menjalankan
./qa/e2e/run.sh 03-storefront-order
./qa/e2e/run.sh --grep="D-01"
```

`run.sh` memuat `qa/e2e/.env` bila ada, mencari binary Playwright di
`node_modules/.bin/playwright` worktree, lalu fallback ke `node_modules` repo
utama (worktree), lalu `PATH`. Tidak perlu menjalankan `pnpm install` ulang bila
dependency repo utama sudah ada.

4. Bukti hasil ada di `qa/reports/e2e/`:
   - `results.json` — hasil mesin, cocok untuk rekap lulus/gagal/skip;
   - `html/index.html` — laporan HTML Playwright;
   - `artifacts/` — screenshot, video, trace untuk test gagal;
   - screenshot evidence yang di-attach oleh test ada di report.

## Sifat Test dan Prasyarat Data

- Test dengan kredensial akan **skip** dengan alasan jelas bila variabel akun
  belum diisi. Itu bukan lulus; catat sebagai `belum diuji` di laporan QA.
- Test alur order (`03`) membutuhkan seed/fixture yang punya minimal satu menu
  etalase dengan fee jastip, QRIS aktif, dan akun Admin untuk verifikasi. Bila
  menu/QRIS belum siap, test gagal dengan pesan prasyarat, bukan skip.
- Test klaim pool (`05`) hanya mengubah data bila `QA_CLAIM_POOL=1`. Isi juga
  `QA_POOL_ORDER` dengan nomor order uji siap proses yang belum diklaim. Gunakan
  order baru untuk setiap eksekusi. Default hanya memeriksa pool dan batas role.
- Test laporan Admin (`04`) mengubah filter tanggal, bukan data order. Test QRIS
  hanya membaca halaman, tidak mengganti QRIS.
- Jangan menjalankan spec yang memutasi data pada tenant produksi. Gunakan
  environment staging/lokal dengan seed uji.
- Gunakan password uji dan jangan menempel token/secret di laporan.

## Jika URL/Selector Berbeda

Script ini berbasis kontrak PRD/PAGES/design system. Bila aplikasi hasil
integrasi memakai label atau struktur berbeda:

- sesuaikan URL/port lewat `qa/e2e/.env`, bukan hardcode di test;
- sesuaikan selector di `qa/e2e/lib/helpers.mjs` atau spec terkait;
- jangan menambah `data-testid` ke kode produk dari task QA ini; minta perubahan
  lewat Rani/fullstack bila perlu;
- catat perbedaan selector sebagai temuan minor/blocker sesuai dampak, lalu
  perbarui script setelah disepakati.

## Batas Scope

- E2E otomatis mencakup flow utama dan guard penting, bukan seluruh 102 test
  case `TEST_CASES.md`.
- Exploratory checklist menutup area yang sulit diotomatiskan: race condition,
  error state, upload edge, perbedaan browser, keyboard screen reader, dan
  observasi visual.
- Fitur lanjutan di luar MVP tidak diuji sebagai kewajiban lulus. Catat sebagai
  backlog bila ditemukan.
