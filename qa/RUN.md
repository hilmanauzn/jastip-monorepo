# Panduan Menjalankan Stack untuk QA (Manual + Playwright E2E)

Tanggal: 2026-12-30. Branch acuan: `feature/fullstack` (berisi merge designer NOTA
+ PM v2.1 + QA `qa/`). Tidak ada push/deploy. Migration DB produksi belum dijalankan.

## 1. Prasyarat

- Node >= 20, pnpm 9.
- Dependency terpasang: `pnpm install --frozen-lockfile`.
- Browser Playwright (Chromium) tersedia: bila belum,
  `pnpm exec playwright install chromium`.
- Backend butuh database. Pilih salah satu:

### Opsi A — PostgreSQL lokal/Neon (disarankan untuk QA penuh)

```bash
export DATABASE_URL="postgresql://user:password@host:5432/dbname"
export PLATFORM_BASE_DOMAIN=localhost
pnpm --filter @jastip/shared-types db:generate
pnpm --filter @jastip/shared-types db:push
pnpm --filter @jastip/shared-types db:seed
```

Jangan menjalankan migrasi ke database produksi. File migration SQL Postgres ada
di `packages/shared-types/prisma/migrations/` untuk deployment nanti (butuh izin Bos).

### Opsi B — SQLite sementara (offline, tanpa Postgres)

```bash
# dari root repo
cd packages/shared-types
# Prisma 5 tidak mendukung Json di SQLite.
node <<'NODE'
const fs = require('node:fs');
const schema = fs.readFileSync('prisma/schema.prisma', 'utf8')
  .replace(/provider\s*=\s*"postgresql"/, 'provider = "sqlite"')
  .replace(/\bJson\?/g, 'String?')
  .replace(/\bJson\b/g, 'String');
if (!/provider\s*=\s*"sqlite"/.test(schema) || /\bJson\b/.test(schema)) {
  throw new Error('Konversi skema SQLite gagal');
}
fs.writeFileSync('prisma/.harness-schema.prisma', schema);
NODE
```

Jika konversi berhasil, buat database baru. Salin nilai `DATABASE_URL` untuk terminal backend.

```bash
qa_dir=$(mktemp -d) && export DATABASE_URL="file:$qa_dir/jastip-qa.db" &&
echo "$DATABASE_URL" &&
pnpm exec prisma validate --schema prisma/.harness-schema.prisma &&
pnpm exec prisma db push --schema prisma/.harness-schema.prisma --skip-generate &&
pnpm exec prisma generate --schema prisma/.harness-schema.prisma &&
PLATFORM_BASE_DOMAIN=localhost pnpm exec tsx prisma/seed.ts
```

Setelah selesai QA dengan SQLite, kembalikan Prisma client Postgres:

```bash
# dari root repo
cd packages/shared-types &&
DATABASE_URL=postgresql://localhost:5432/jastip_qa pnpm db:generate &&
rm -f prisma/.harness-schema.prisma
```

## 2. Jalankan tiga server (terminal terpisah)

```bash
# 1) Backend API — port 8080
cd apps/backend
DATABASE_URL="$DATABASE_URL" JWT_SECRET="qa-local-secret" \
  PLATFORM_BASE_DOMAIN=localhost PORT=8080 CORS_ORIGIN="http://localhost:3000,http://localhost:4001" \
  pnpm dev
# health: http://localhost:8080/health

# 2) Backoffice dashboard — port 3000
cd apps/dashboard
NEXT_PUBLIC_API_URL=http://localhost:8080 pnpm dev
# buka http://localhost:3000/login

# 3) Storefront customer — port 4001
cd apps/storefront
NEXT_PUBLIC_API_URL=http://localhost:8080 pnpm dev
# buka http://localhost:4001 atau http://demo.localhost:4001
```

Catatan:

- `NEXT_PUBLIC_API_URL` dibaca saat dev/build; pastikan backend di `http://localhost:8080`.
- `apps/storefront` di `localhost`/`127.0.0.1` otomatis mengirim
  `X-Tenant-Host: demo.localhost` (tenant demo). `http://demo.localhost:4001` juga
  bekerja; tidak perlu edit `/etc/hosts` di Chromium.
- Backend dev menerima `X-Tenant-Host` dan (NODE_ENV != production) `?tenant=<slug>`.
- Untuk SQLite, gunakan nilai `DATABASE_URL` dari opsi B di terminal backend.
- Data upload (QRIS/bukti/receipt) default di `apps/backend/uploads` (atau `UPLOAD_DIR`).
  Storage R2/S3 hanya aktif bila `STORAGE_DRIVER=s3|r2` + env `S3_*` diisi.

## 3. Seed demo & akun

Seed (`packages/shared-types/prisma/seed.ts`) membuat:

| Peran | Email | Password | Tenant / catatan |
|---|---|---|---|
| Super Admin | `superadmin@jastip.test` | `password123` | Platform |
| Admin Jastiper | `admin@demo.com` | `password123` | Tenant `demo` (`Jastip Viral Bandung`), domain `demo.localhost` |
| Admin Jastiper | `admin@demo2.com` | `password123` | Tenant `demo-2` (`Oleh-Oleh Bandung`) |
| Re-Jastiper | `rejastiper@demo.com` | `password123` | Multi-tenant `demo` + `demo-2` |
| Customer | `customer@demo.com` | `password123` | Tenant `demo` |

Data seed tenant `demo`: 5 menu etalase (4 global + 1 custom) dengan harga & fee
jastip Rp5.000/unit, QRIS aktif `QRIS Utama`, Toko global `Tjilaki` & `Mie Gacoan`.
Tenant `demo-2` punya fee Rp3.000/unit, 2 menu, QRIS aktif.
Seed tidak membuat order contoh. Spec `03` membuat order guest sendiri; spec `05`
klaim pool hanya berjalan bila ada order `READY_TO_PROCESS` (buat manual lewat
aplikasi/API atau biarkan `QA_CLAIM_POOL` kosong sehingga test di-skip).

## 4. Konfigurasi `qa/e2e/.env` untuk stack ini

Salin lalu isi:

```bash
cp qa/e2e/.env.example qa/e2e/.env
```

Isi yang cocok dengan stack/seed di atas:

```env
QA_STOREFRONT_URL=http://localhost:4001
QA_BACKOFFICE_URL=http://localhost:3000
QA_API_URL=http://localhost:8080

QA_TENANT_HOST=demo.localhost
QA_TENANT_SLUG=demo
QA_TENANT_NAME="Jastip Viral Bandung"
QA_SECOND_TENANT_SLUG=demo-2
QA_SECOND_TENANT_NAME="Oleh-Oleh Bandung"

QA_ADMIN_EMAIL=admin@demo.com
QA_ADMIN_PASSWORD=password123
QA_REJASTIPER_EMAIL=rejastiper@demo.com
QA_REJASTIPER_PASSWORD=password123
QA_SUPERADMIN_EMAIL=superadmin@jastip.test
QA_SUPERADMIN_PASSWORD=password123
QA_CUSTOMER_EMAIL=customer@demo.com
QA_CUSTOMER_PASSWORD=password123

# QA_CLAIM_POOL=1   # aktifkan hanya bila ada order READY_TO_PROCESS siap diklaim
# QA_POOL_ORDER=ORD-20261230-A1B2C3  # ganti dengan nomor order uji yang belum diklaim
```

Port bawaan QA sama dengan port aplikasi: storefront `4001`, dashboard `3000`, API `8080`.
Jika kamu memakai port lain, ubah URL terkait di `qa/e2e/.env`.

Jalankan dari root repo:

```bash
./qa/e2e/run.sh --list                  # lihat daftar test
./qa/e2e/run.sh                         # semua spec
./qa/e2e/run.sh 03-storefront-order     # satu spec
./qa/e2e/run.sh --grep="D-01"
```

Hasil di `qa/reports/e2e/` (`results.json`, `html/index.html`, `artifacts/`);
folder `qa/reports/` sudah di-ignore lewat `qa/.gitignore` — jangan commit.

## 5. Catatan kecocokan kontrak/selector untuk QA

Temuan awal sebelum menjalankan E2E (produk tidak diubah pada task merge QA ini;
perlu penyesuaian script QA atau keputusan lanjutan):

1. **Format nomor order/resi/receipt**: spec `03` memeriksa tanggal dan 6 karakter
   heksadesimal (`\d{8}-[A-F0-9]{6}`) setelah awalan `ORD-`, `JST-`, atau `RCP-`.
2. **Pilih tenant**: halaman `/select-tenant` menampilkan kartu berisi nama tenant
   dan tombol `Pilih Tenant`. Helper QA mencari teks nama tenant lalu klik; klik
   pada teks `<p>` tidak memilih tenant — sesuaikan helper agar klik tombol
   `Pilih Tenant` pada kartu yang sesuai (atau beri aksesibel name tenant pada
   tombol).
3. **Form bukti bayar guest**: input nama pengirim memakai placeholder
   (`Nama pengirim di mutasi/QRIS`), belum `<label>`; spec `03` hanya mengisi bila
   label ditemukan, sehingga backend menolak `Nama pengirim wajib diisi`. Perlu
   tambah label (produk) atau isi via placeholder (QA).
4. **Peringatan privasi tracking**: teks peringatan privasi bukti pembelian baru
   tampil setelah ada bukti pembelian; spec `03` mengharapkan teks privasi setelah
   verifikasi pembayaran sebelum bukti pembelian diunggah.
5. **Label custom domain**: halaman `/super-admin/domains` menulis "Custom domain
   penuh ... belum tersedia"; spec `06` mencari frasa persis "belum tersedia di
   MVP". Sesuaikan salah satu.
6. **Laporan Admin**: endpoint `GET /api/admin/reports/summary` dan halaman
   `/admin/reports` sudah sesuai PM v2.1 (tanpa Toko/menu terlaris/ekspor).
   Halaman `/admin/reports` menampilkan validasi klien `Tanggal "Dari" tidak boleh
   setelah tanggal "Sampai".` (cocok pola validasi spec `04`).

## 6. Catatan manual testing

- Akun demo seed di atas; jangan pakai data produksi.
- Dark mode: toggle `aria-label="Ganti mode terang atau gelap"` di header
  storefront/topbar backoffice/login; cek `html[data-theme="dark"]`,
  `localStorage['jastip-theme']`, dan `colorScheme`.
- QRIS tetap di kanvas putih pada kedua tema; receipt PNG tetap terang.
- Untuk bukti upload QRIS/bukti bayar, gunakan PNG kecil valid (mis. 1x1 PNG).
- Jika menjalankan E2E pada tenant yang sama berulang kali, data order akan
  bertambah; tidak ada endpoint hapus order (memang tidak boleh dihapus). Gunakan
  DB seed baru bila ingin bersih.
