# Quick Reference — Platform Jastip Multi-Tenant White-Label

**Tanggal**: 2026-12-30  
**Status**: PRD v2.1 disetujui Bos; laporan MVP dan dark mode masuk scope

## Tautan Dokumen

- `PRD.md` — kebutuhan produk dan keputusan
- `docs/DATA_MODEL.md` — tabel, relasi, constraint, isolasi tenant
- `docs/API.md` — endpoint dan tenant resolution
- `docs/PAGES.md` — halaman storefront dan dashboard per role
- `TEST_CASES.md` — 102 test case konsep baru per domain (belum dieksekusi)
- `qa/README.md` — cara menjalankan E2E Playwright dan aset QA
- `qa/EXPLORATORY_CHECKLIST.md` — charter exploratory manual dan gate blocker
- `STATUS.md` — status proyek saat ini

## Konsep Inti

- Bukan marketplace. Tidak ada daftar publik jastiper. Customer tidak memilih jastiper.
- Setiap Admin Jastiper punya tenant, subdomain platform, dan storefront white-label.
- Harga = harga menu + fee jastip flat Rupiah per unit. Harga menu dan fee jastip
  selalu ditampilkan terpisah.
- Pembayaran = QRIS statis milik Admin Jastiper tenant, diverifikasi manual.
- Verifikasi pembayaran memicu receipt dan satu nomor resi per order.
- Pelaksana = Admin Jastiper sendiri atau Re-Jastiper (assign manual atau pool klaim).
- Pelaksana mengunggah bukti pembelian. Customer tracking lewat link unik atau resi
  plus verifikasi nomor HP tanpa OTP. Bukti pembelian tampil di tracking dengan
  peringatan privasi.
- Admin Jastiper dapat mengundang/mendaftarkan Re-Jastiper ke tenantnya.
- Super Admin mengelola tenant, domain, katalog Toko dan menu global, user, dan
  monitoring read-only.
- Admin Jastiper punya laporan `/admin/reports`: ringkasan order per status dan
  performa Re-Jastiper (tanpa data pribadi customer). Scope MVP sesuai D-09.
- Desain NOTA dan dark mode wajib di MVP (storefront dan backoffice). Receipt PNG
  tetap template terang kanvas 720px.

## Keputusan Desain Terkunci

- D-01: `/admin/reports` masuk MVP; AJ-17 Wajib MVP.
- D-02: storefront header ringkas + sticky cart bar, tanpa bottom tab bar.
- D-03: dark mode wajib dengan token gelap terpisah, toggle tersimpan, tanpa flash,
  dan kontras AA; receipt PNG tetap terang.
- D-04: `resolveTenantBrand()` menjaga kontras AA di light dan dark.
- D-05: font Plus Jakarta Sans + JetBrains Mono via `next/font/google`.
- D-06: receipt PNG kanvas 720px, tata letak struk.
- D-07: custom domain read-only, label "Belum tersedia di MVP".
- D-08: pool Re-Jastiper hanya ringkasan item/catatan/waktu, tanpa nama/HP/alamat
  customer.
- D-09: laporan MVP hanya ringkasan order per status dan per Re-Jastiper.

## Istilah

| Istilah | Arti singkat |
|---|---|
| Admin Jastiper | Pemilik/operator tenant. Jangan sebut "Admin Toko" |
| Re-Jastiper | Pelaksana order opsional, bisa di beberapa tenant |
| Super Admin | Operator platform |
| Customer | Pembeli di storefront tenant |
| Toko | Merchant sumber menu di katalog global |
| Receipt | Bukti pembayaran otomatis berupa gambar PNG setelah verifikasi |
| Resi | Nomor tracking unik yang terbit bersama receipt |

## Status Order

1. Menunggu Pembayaran (`WAITING_PAYMENT`)
2. Pembayaran Diverifikasi (`PAYMENT_VERIFIED`)
3. Siap Diproses (`READY_TO_PROCESS`)
4. Diproses (`IN_PROCESS`)
5. Bukti Pembelian Diunggah (`PURCHASE_PROOF_UPLOADED`)
6. Selesai (`COMPLETED`)
7. Gagal/Kadaluarsa (`FAILED_EXPIRED`)

Aturan penting:

- Tidak ada timeout otomatis. Admin Jastiper menandai Gagal/Kadaluarsa manual.
- Hanya Admin Jastiper yang boleh verifikasi bayar, tandai siap, selesaikan, dan
  tandai gagal.
- Re-Jastiper hanya mulai proses dan unggah bukti pembelian untuk order yang
  di-assign/diklaim di tenant aktif.
- Super Admin tidak boleh mengubah status order tenant.

## Role dan Akses

- `SUPER_ADMIN`: platform role di `users`, tanpa membership tenant.
- `ADMIN_JASTIPER`: satu membership aktif per tenant di MVP.
- `RE_JASTIPER`: membership aktif di satu atau beberapa tenant, pilih tenant aktif
  setelah login.
- Customer: akun per tenant atau guest checkout.

## Rencana Aplikasi

- `apps/dashboard` → backoffice multi-role (Super Admin, Admin Jastiper, Re-Jastiper).
- `apps/pos` → diganti `apps/storefront` untuk customer.
- `apps/backend` → Express, Prisma, PostgreSQL, direset ke kontrak baru.

## Catatan

Dokumen dan artefak konsep lama POS resto sudah dihapus dari branch ini. Jangan
memakai kredensial atau seed lama sebagai acuan produk baru.
