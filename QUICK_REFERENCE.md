# Quick Reference — Platform Jastip Multi-Tenant White-Label

**Tanggal**: 2026-12-30  
**Status**: Konsep baru, PRD final menunggu review final Bos

## Tautan Dokumen

- `PRD.md` — kebutuhan produk dan keputusan
- `docs/DATA_MODEL.md` — tabel, relasi, constraint, isolasi tenant
- `docs/API.md` — endpoint dan tenant resolution
- `docs/PAGES.md` — halaman storefront dan dashboard per role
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

Kode dan dokumen lama (`PRD-01..08`, `WORK_PLAN.md`, `TEST_CASES.md`,
`PROJECT_PLAN.md`, `DESIGN*.md`, `design/mockups/**`) berasal dari konsep POS resto
dan ditandai USANG. Jangan memakai kredensial atau seed lama sebagai acuan produk
baru.
