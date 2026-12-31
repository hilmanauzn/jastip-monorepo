# DESIGN.md: Sistem Desain NOTA v3.1

**Status**: Disetujui Bos (i13). `/admin/reports` masuk MVP (i14), dark mode wajib MVP (i15)
**Tanggal**: 2026-12-30
**Pemilik**: designer
**Induk**: [`PRD.md`](PRD.md), [`docs/PAGES.md`](docs/PAGES.md)
**Menggantikan**: seluruh dokumen desain konsep POS resto yang sudah dihapus

---

## 1. Arah Desain

**NOTA** adalah nama sistem desain ini. Motifnya struk belanja: garis putus-putus,
nomor kode monospaced, dan pemisahan tegas antara **harga menu** dan **fee jastip**.
Motif ini berasal langsung dari inti produk: setiap order menghasilkan receipt dan
nomor resi, dan aturan bisnis paling penting adalah transparansi harga.

**Design Read**: storefront customer mobile-first untuk pembeli makanan viral di
Bandung, bahasa visual hangat, jujur, dan mudah dipindai; backoffice operasional
untuk Admin Jastiper, Re-Jastiper, dan Super Admin, bahasa visual tenang dan padat
data. Dial: **ENERGY 2 / RHYTHM 2 / MOTION 1**.

| Dial | Nilai | Alasan |
|---|---|---|
| ENERGY | 2 | Storefront boleh hangat dan berkarakter lewat warna tenant, kartu menu, dan tipografi tegas. Backoffice lebih tenang. Tidak ada efek dekoratif. |
| RHYTHM | 2 | Storefront berganti antara header brand, grid menu per Toko, dan ringkasan struk. Backoffice berganti antara antrean kerja, tabel, dan panel detail. Tidak seragam, tidak kacau. |
| MOTION | 1 | Hanya umpan balik state: hover, fokus, tekan, buka/tutup panel. Tidak ada animasi loop atau dekoratif. `prefers-reduced-motion` dimatikan. |

### 1.1 Satu sistem, dua permukaan

| Aspek | Storefront customer | Backoffice operasional |
|---|---|---|
| Atribut CSS | `data-surface="storefront"` | `data-surface="backoffice"` |
| Tema | Terang default, gelap lewat `data-theme="dark"` | Terang default, gelap lewat `data-theme="dark"` |
| Latar | Hangat `paper-50` (#FFF9EE) | Sejuk chalk (#F2F5F3) |
| Aksen | Warna brand tenant (`primary_color`), default Sambal | Daun hijau `daun-700` (#0F5A43) |
| Tipografi | Plus Jakarta Sans, judul lebih besar | Plus Jakarta Sans, rapat dan operasional |
| Bentuk | Radius kartu 14px, tombol 12px | Radius kartu 10px, kontrol 8px |
| Elevasi | Border tipis + bayangan hanya pada bar keranjang sticky dan struk | Border tipis; bayangan hanya overlay/drawer |
| Navigasi | Header ringkas + bar keranjang sticky | Sidebar desktop, bottom nav + sheet di mobile |
| Fokus pengguna | Yakin harga, bayar, lacak | Ambil keputusan order secepat mungkin |

Storefront tidak pernah menampilkan tautan lintas tenant atau daftar jastiper.
Backoffice tidak pernah memakai warna brand tenant untuk area operasional, supaya
identitas tenant dan alat kerja operator tidak tertukar.

### 1.2 Identitas yang tidak bisa ditukar merek

- **Garis struk putus-putus** memisahkan harga menu dari fee jastip di kartu menu,
  keranjang, checkout, detail order, receipt, dan tracking.
- **Kode monospaced** untuk nomor order, nomor resi, nomor receipt, dan waktu
  transaksi. Angka uang memakai sans dengan `tabular-nums`, bukan monospace penuh.
- **Label status selalu berupa teks + ikon**, warna hanya penegas.
- **Nada copy**: langsung, sopan, tanpa jargon. Contoh: "Total tagihan", bukan
  "Grand total"; "Unggah bukti bayar", bukan "Submit proof".

### 1.3 Mode terang dan gelap (wajib MVP)

Keputusan Bos i15: dark mode wajib di MVP untuk storefront dan backoffice. Aturan:

- Setiap permukaan memakai token terpisah untuk terang dan gelap. Tema gelap
  dipasang sebagai `data-theme="dark"` pada elemen yang sama dengan
  `data-surface`, misalnya `<main data-surface="storefront" data-theme="dark">`.
- Tema gelap **bukan** inversi otomatis. Permukaan gelap memakai palet hangat
  charcoal untuk storefront dan pine gelap untuk backoffice, dengan token teks,
  border kontrol, status, dan elevasi sendiri.
- Toggle tema tersedia di header ringkas storefront dan topbar backoffice, berupa
  tombol ikon dengan nama aksesibel "Ganti mode terang atau gelap". Preferensi awal
  mengikuti `prefers-color-scheme`; pilihan manual pengguna disimpan dan
  dipertahankan antar halaman. Implementasi tidak boleh menyebabkan kilatan tema
  yang salah saat render awal.
- Warna brand tenant memakai `resolveTenantBrand(primary_color, theme)`. Pada tema
  gelap, teks tautan (`ink`) dicerahkan sampai kontras di kartu gelap minimal 7:1
  agar tetap kuat di atas tint gelap; tombol utama tetap memakai teks putih AA.
- Dokumen cetak dan gambar tetap terang: receipt PNG memakai template terang yang
  sama di kedua tema, QRIS selalu ditampilkan di kanvas putih agar dapat dipindai,
  dan gambar menu memakai token `--surface-media` sebagai placeholder.
- Semua pasangan teks dan border kontrol pada kedua tema wajib lulus WCAG 2.1 AA.
  Mockup varian gelap ada di `design/mockups/*-dark.html` untuk layar utama.

---

## 2. Token Warna

Sumber nilai: [`packages/ui/src/design-system/tokens.css`](packages/ui/src/design-system/tokens.css)
dan [`tokens.ts`](packages/ui/src/design-system/tokens.ts).

### 2.1 Palet inti

| Kelompok | Token | Nilai | Peran |
|---|---|---|---|
| Netral | `ink-950` | `#161A17` | Teks utama |
| Netral | `ink-600` | `#4B544E` | Teks sekunder |
| Netral | `ink-500` | `#5E6A62` | Teks muted di storefront |
| Netral | `ink-50` | `#F2F5F3` | Latar backoffice |
| Hangat | `paper-50` | `#FFF9EE` | Latar storefront |
| Hangat | `paper-100` | `#FBF3E4` | Isian halus storefront |
| Putih | `white` | `#FFFFFF` | Kartu dan permukaan |
| Daun | `daun-700` | `#0F5A43` | Aksi utama backoffice |
| Daun | `daun-800` | `#0B4433` | Hover aksi utama backoffice |
| Sambal | `sambal-600` | `#B93E1C` | Brand storefront default |
| Sambal | `sambal-700` | `#9E3318` | Teks tautan dan hover storefront |

Palet inti aktif per layar dibatasi 2 sampai 3 warna ditambah aksen. Warna status
adalah sistem semantik terpisah, bukan hiasan.

### 2.2 Token permukaan

| Peran | Storefront | Backoffice |
|---|---|---|
| `--surface-bg` | `#FFF9EE` | `#F2F5F3` |
| `--surface-card` | `#FFFFFF` | `#FFFFFF` |
| `--surface-subtle` | `#FBF3E4` | `#F2F5F3` |
| `--surface-media` | `#F2E7D5` | `#E6EBE8` |
| `--surface-border` | `#EBE2D2` | `#D6DFD9` |
| `--surface-border-control` | `#8C7D66` | `#7A877F` |
| `--text-primary` | `#161A17` | `#161A17` |
| `--text-secondary` | `#4B544E` | `#4B544E` |
| `--text-muted` | `#5E6A62` | `#55615A` |
| `--accent` | brand tenant | `#0F5A43` |
| `--accent-soft` | brand tenant 10% | `#EAF4EF` |
| `--focus-ring` | brand tenant gelap | `#0F5A43` |
| Radius kontrol | 10px | 8px |
| Radius kartu | 14px | 10px |

Border dekoratif boleh tipis. Border kontrol (input, select, textarea, tombol
outline) wajib memakai `--surface-border-control` dengan kontras minimal 3:1.

### 2.3 Warna brand tenant

`tenants.primary_color` bebas hex. Aturan:

1. Warna tenant hanya dipakai untuk aksen storefront: tombol utama, tautan, garis
   fokus, header brand.
2. `resolveTenantBrand(hex, theme)` di `tokens.ts` menurunkan empat nilai:
   `--tenant-brand-solid`, `--tenant-brand-hover`, `--tenant-brand-soft`, dan
   `--tenant-brand-ink`. Mode terang menggelapkan warna ke arah `ink-950` sampai
   teks putih mencapai 4.5:1 dan teks tautan mencapai 4.5:1 di atas `paper-50`.
   Mode gelap menjaga teks putih minimal 4.5:1, mengusahakan batas tombol minimal
   3:1 terhadap kartu gelap, mencerahkan teks tautan sampai 7:1 di kartu gelap,
   dan memakai tint 18% pada kartu gelap.
3. Jika `primary_color` kosong, pakai `sambal-600` (#B93E1C).
4. Warna tenant tidak pernah dipakai untuk teks isi tanpa perhitungan kontras,
   dan tidak pernah dipakai di backoffice.
5. Contoh tenant di mockup memakai `#B93E1C`. Tema terang: teks putih di atasnya
   5.57:1, tautan `#9E3318` di `paper-50` 6.81:1. Tema gelap: teks putih 5.57:1,
   hover `#C64A24` dengan teks putih 4.77:1, tautan `#F3B69E` di kartu gelap
   9.88:1, tint `#3A1D13`.

### 2.4 Status order dan pembayaran

Label mengikuti PRD §5. Warna tidak berdiri sendiri.

| Kode | Label UI | Latar | Teks | Solid |
|---|---|---|---|---|
| `WAITING_PAYMENT` | Menunggu Pembayaran | `#FFF4D6` | `#5C3B00` | `#7A4E00` |
| `PAYMENT_VERIFIED` | Pembayaran Diverifikasi | `#E8F2F8` | `#164A6A` | `#1A577C` |
| `READY_TO_PROCESS` | Siap Diproses | `#EAF4EF` | `#0F5A43` | `#0F5A43` |
| `IN_PROCESS` | Diproses | `#E9EDEA` | `#2B322D` | `#2B322D` |
| `PURCHASE_PROOF_UPLOADED` | Bukti Pembelian Diunggah | `#FDF0EA` | `#9E3318` | `#9E3318` |
| `COMPLETED` | Selesai | `#E6F3EA` | `#17613A` | `#1B6B3F` |
| `FAILED_EXPIRED` | Gagal/Kadaluarsa | `#FCEBE9` | `#8F1F16` | `#A92A20` |

Status payment attempt: `SUBMITTED` memakai nada Menunggu, `VERIFIED` memakai nada
Selesai, `REJECTED` memakai nada Gagal.

Ikon status: jam untuk Menunggu Pembayaran, perisai centang untuk Pembayaran
Diverifikasi, kotak siap untuk Siap Diproses, keranjang untuk Diproses, struk untuk
Bukti Pembelian Diunggah, centang untuk Selesai, tanda seru untuk Gagal/Kadaluarsa.

### 2.5 Kontras WCAG AA (diverifikasi)

| Pasangan | Rasio |
|---|---|
| Teks utama `ink-950` di `paper-50` | 16.78:1 |
| Teks sekunder `ink-600` di `paper-50` | 7.48:1 |
| Teks muted `ink-500` di `paper-50` | 5.40:1 |
| Teks muted `ink-500` di putih | 5.65:1 |
| Teks utama `ink-950` di latar backoffice | 16.02:1 |
| Teks muted `#55615A` di putih | 6.47:1 |
| Putih di `daun-700` | 8.19:1 |
| Putih di `sambal-600` | 5.57:1 |
| Putih di `sambal-700` | 7.14:1 |
| `sambal-700` di `sambal-50` | 6.40:1 |
| `warning-fg` di `warning-bg` | 9.21:1 |
| Putih di `warning-solid` | 7.20:1 |
| `info-fg` di `info-bg` | 8.32:1 |
| Putih di `info-solid` | 7.78:1 |
| `success-fg` di `success-bg` | 6.54:1 |
| Putih di `success-solid` | 6.52:1 |
| `danger-fg` di `danger-bg` | 7.66:1 |
| Putih di `danger-solid` | 6.91:1 |
| `process-fg` di `process-bg` | 11.13:1 |
| Teks sidebar `#E7EFEA` di `#13201B` | 14.34:1 |
| Muted sidebar `#A7B8AF` di `#13201B` | 8.09:1 |
| Placeholder `#6B7670` di putih | 4.72:1 |
| Border kontrol storefront `#8C7D66` di `paper-50` | 3.82:1 |
| Border kontrol backoffice `#7A877F` di putih | 3.75:1 |

Kontras tema gelap (diverifikasi):

| Pasangan | Rasio |
|---|---|
| Storefront gelap `text-primary` di `surface-bg` | 16.91:1 |
| Storefront gelap `text-primary` di `surface-card` | 15.55:1 |
| Storefront gelap `text-secondary` di `surface-bg` | 11.86:1 |
| Storefront gelap `text-muted` di `surface-bg` / `surface-card` | 8.22:1 / 7.56:1 |
| Storefront gelap placeholder `#A79B8A` di `surface-card` | 6.34:1 |
| Putih di brand solid `#B93E1C` / hover `#C64A24` | 5.57:1 / 4.77:1 |
| Brand ink `#F3B69E` di `surface-bg` / `surface-card` / `soft` | 10.75:1 / 9.88:1 / 8.79:1 |
| Border kontrol `#9C8D78` di `surface-bg` / `surface-card` | 5.82:1 / 5.35:1 |
| Backoffice gelap `text-primary` di `surface-bg` / `surface-card` | 16.75:1 / 15.28:1 |
| Backoffice gelap `text-secondary` di `surface-bg` | 11.84:1 |
| Backoffice gelap `text-muted` di `surface-bg` / `surface-card` | 8.73:1 / 7.96:1 |
| Backoffice gelap placeholder `#93A59B` di `surface-card` | 6.50:1 |
| Putih di accent `#1D7B5C` / hover `#228563` | 5.20:1 / 4.56:1 |
| Backoffice gelap accent ink `#A8D8C2` di `surface-bg` / `surface-card` / `soft` | 11.67:1 / 10.65:1 / 8.89:1 |
| Border kontrol `#869B90` di `surface-bg` / `surface-card` | 6.25:1 / 5.70:1 |
| Sidebar gelap `#E7EFEA` / muted `#A7B8AF` di `#0B110E` | 16.29:1 / 9.19:1 |
| Status gelap fg di bg: waiting / verified / ready / processing / proof / completed / failed | 10.02 / 8.79 / 8.37 / 10.52 / 8.50 / 8.44 / 8.87:1 |

Verifikasi ulang: `node design/check.mjs` (kontras tema terang dan gelap,
sinkronisasi `tokens.ts` dengan `tokens.css`, 55 pasangan kontras CSS, link mockup,
dan 110 pemeriksaan viewport).

### 2.6 Token permukaan gelap

| Peran | Storefront gelap | Backoffice gelap |
|---|---|---|
| `--surface-bg` | `#14110D` | `#0F1512` |
| `--surface-card` | `#1E1A15` | `#161F1B` |
| `--surface-subtle` | `#27221C` | `#1E2A24` |
| `--surface-media` | `#2B231A` | `#1E2A24` |
| `--surface-border` | `#3A332A` | `#2C3B34` |
| `--surface-border-control` | `#9C8D78` | `#869B90` |
| `--text-primary` | `#F9F2E6` | `#F0F5F1` |
| `--text-secondary` | `#D6CCBD` | `#C5D2CB` |
| `--text-muted` | `#B5AA99` | `#A6B6AD` |
| `--text-placeholder` | `#A79B8A` | `#93A59B` |
| `--accent` | brand tenant (`#B93E1C`) | `#1D7B5C` |
| `--accent-hover` | brand tenant (`#C64A24`) | `#228563` |
| `--accent-soft` | `#3A1D13` | `#123125` |
| `--accent-ink` | `#F3B69E` | `#A8D8C2` |
| `--focus-ring` | `#F3B69E` | `#A8D8C2` |
| `--sidebar-bg` | tidak dipakai | `#0B110E` |
| Status tones | 7 pasangan bg/fg gelap di `tokens.css` | 7 pasangan bg/fg gelap di `tokens.css` |

---

## 3. Tipografi

**Sans**: Plus Jakarta Sans (400, 500, 600, 700, 800), dipilih karena dibuat di
Indonesia, punya bentuk huruf yang ramah untuk brand jajan, dan tetap sangat
terbaca di ukuran kecil. Fallback: Inter, system-ui.
**Mono**: JetBrains Mono (500, 600), khusus nomor order, nomor resi, nomor receipt,
waktu ringkas, dan payload teknis. Tidak dipakai untuk judul atau paragraf.

| Peran | Ukuran mobile | Ukuran desktop | Berat | Contoh |
|---|---|---|---|---|
| Judul brand storefront | 28px / 1.2 | 36px / 1.2 | 800 | Nama tenant |
| Judul halaman backoffice | 22px / 1.25 | 24px / 1.25 | 700 | Daftar order |
| Judul bagian | 18px / 1.3 | 20px / 1.3 | 700 | Perlu dicek |
| Nama menu / kartu | 16px / 1.35 | 16px / 1.35 | 700 | Seblak Jeletot |
| Isi | 15px / 1.55 | 15px / 1.55 | 400 | Deskripsi menu |
| Tabel backoffice | 14px / 1.45 | 14px / 1.45 | 400 | Nama pelanggan |
| Label form | 13px / 1.35 | 13px / 1.35 | 600 | Nomor HP/WhatsApp |
| Metadata / kode | 12px / 1.4 | 12px / 1.4 | 500 | ORD-20261230-000124 |

Aturan:

- Input minimal 16px agar tidak memicu zoom otomatis di iOS.
- Heading memakai `clamp()` untuk judul besar; teks isi tidak diperkecil di bawah 13px.
- Angka uang memakai `font-variant-numeric: tabular-nums`.
- Tidak ada uppercase dengan letter-spacing lebar. Label ditulis normal, sentence case.
- Lebar paragraf nyaman: 60 sampai 72 karakter. Teks panjang di tablet tidak
  direntangkan penuh.

---

## 4. Spasi, Grid, dan Breakpoint

Skala spasi 4px: `4, 8, 12, 16, 20, 24, 32, 40, 48, 64`.

| Breakpoint | Lebar | Storefront | Backoffice |
|---|---|---|---|
| Base | 0 sampai 479px | 1 kolom, padding 16px, padding bawah + safe-area | 1 kolom, bottom nav 56px + safe-area |
| `sm` | 480px | 1 kolom nyaman, maks 640px | Kartu ringkasan 2 kolom |
| `md` | 768px | Grid menu 2 kolom, maks 720px | Tabel lebar penuh tanpa sidebar; filter toolbar |
| `lg` | 1024px | Grid menu 3 kolom, maks 1040px, konten terpusat | Sidebar 232px + konten |
| `xl` | 1280px | Konten maks 1040px | Konten maks 1280px, sidebar tetap 232px |

Aturan mobile-first:

- Target sentuh minimal 48x48px, jarak minimal 8px antar kontrol.
- Tidak ada overflow horizontal di halaman. Tabel backoffice berubah menjadi kartu
  label-nilai di bawah 768px.
- Bar sticky (keranjang, CTA checkout, bottom nav) wajib menyisakan ruang bawah:
  `padding-bottom: calc(56px + env(safe-area-inset-bottom))` atau lebih.
- Bottom sheet/modal di mobile memakai lebar penuh sampai 480px dan tombol tutup
  44px. Di desktop, modal maksimal 520px di tengah.
- Tidak ada `100vh` untuk hero. Tinggi mengikuti konten.
- String panjang (email, nama menu, nomor resi) memakai `min-width: 0` dan
  `overflow-wrap: anywhere`; tombol dan ikon memakai `flex-shrink: 0`.

---

## 5. Radius, Elevasi, Border, dan Gerak

| Token | Nilai | Pemakaian |
|---|---|---|
| `--radius-xs` | 6px | Kode, tag kecil |
| `--radius-sm` | 8px | Kontrol backoffice |
| `--radius-md` | 10px | Input/select storefront, kartu backoffice |
| `--radius-lg` | 14px | Kartu storefront, panel |
| `--radius-xl` | 18px | Sheet mobile |
| `--radius-pill` | 999px | Chip filter dan badge status saja |

Elevasi:

- `--shadow-1`: pemisah halus kartu menu dari latar, tidak untuk semua elemen.
- `--shadow-2`: bar keranjang sticky, sheet, dropdown.
- `--shadow-3`: modal dan overlay.
- Kartu backoffice memakai border 1px, bukan bayangan. Hanya overlay/drawer yang
  memiliki bayangan.

Gerak:

- Durasi 120ms untuk state kecil, 160ms untuk panel, 240ms maksimal untuk drawer.
- Hanya perubahan warna, border, opacity, transform kecil (tekan tombol 0.98).
- Tidak ada loop, parallax, atau animasi masuk berurutan.
- `prefers-reduced-motion: reduce` membuat semua transisi nol.

---

## 6. Komponen

Daftar komponen menargetkan reset `packages/ui` berikutnya. Nama komponen lama
konsep POS resto tidak dipertahankan bila tidak relevan. Semua komponen wajib punya
state default, hover, fokus, aktif, disabled, dan loading bila memanggil server.

### 6.1 Storefront

| Komponen | Isi dan aturan |
|---|---|
| `BrandHeader` | Logo/monogram tenant, nama brand, deskripsi singkat, kontak WhatsApp, tautan Lacak dan Akun. Tidak ada tautan tenant lain. |
| `SearchField` | Placeholder "Cari menu atau Toko". Ikon cari dan tombol bersihkan dengan label aksesibel. |
| `FilterChips` | Filter Toko dan kategori, gulir horizontal dengan petunjuk tepi pudar. Chip aktif memakai bentuk dan bobot, bukan warna saja. |
| `MenuCard` | Gambar 4:3 dengan `width`/`height` atau `aspect-ratio`; nama Toko; nama menu; deskripsi 2 baris; dua baris harga terpisah: "Harga menu Rp20.000" dan "Fee jastip Rp5.000/unit"; status ketersediaan; stepper jumlah dan tombol "Tambah". Menu yang tidak tersedia tetap tampil dengan label jelas dan kontrol nonaktif. |
| `StickyCartBar` | Muncul hanya saat keranjang berisi. Menampilkan jumlah item, ringkasan total sementara, dan tombol "Lihat keranjang". Menyebut bahwa total final dihitung ulang server. |
| `CartLine` | Nama menu, Toko, harga satuan, fee jastip per unit, stepper jumlah, subtotal baris terpisah. Aksi hapus selalu punya label. |
| `OrderSummary` | Tiga baris tetap: Subtotal menu, Total fee jastip, Total tagihan. Rincian harga menu dan fee tidak pernah digabung. |
| `CheckoutForm` | Nama, nomor HP/WhatsApp, catatan. Tautan opsional login/buat akun. Tombol "Buat Order" dengan state loading dan pencegahan submit ganda. |
| `PaymentPanel` | Nominal, gambar QRIS dari snapshot order, nama merchant, instruksi, tombol unduh QRIS. Form bukti bayar: file gambar, nama pengirim, catatan, tombol "Kirim Bukti Bayar". Status terakhir: belum unggah, menunggu verifikasi, ditolak + alasan + tombol "Kirim Ulang Bukti Bayar". |
| `OrderStatusBadge` | Label status + ikon + nada warna dari §2.4. |
| `StatusTracker` | Timeline vertikal: waktu WIB, label status, catatan relevan. Status terminal menampilkan alasan. |
| `ReceiptCard` | Pratinjau gambar receipt PNG, nomor receipt, tombol "Unduh receipt (PNG)". Tidak ada cetak PDF. |
| `ProofGallery` | Galeri bukti pembelian untuk tracking; hanya milik order ini; peringatan privasi (A-07). |
| `TrackingVerifyForm` | Input nomor resi atau token dan nomor HP/WhatsApp; pesan gagal generik; pesan 429 "Terlalu banyak percobaan, coba lagi beberapa saat lagi". |

### 6.2 Backoffice

| Komponen | Isi dan aturan |
|---|---|
| `AppShell` | Sidebar desktop dengan grup berlabel, penanda halaman aktif (bentuk + bobot, bukan warna saja), topbar identitas tenant/peran, tombol keluar. Mobile: bottom nav 4 destinasi utama + sheet "Menu" untuk sisanya. |
| `PageHeader` | Judul halaman, konteks singkat (tenant/role), satu aksi utama. Di mobile, aksi menjadi tombol lebar penuh atau sticky bar bila kritis. |
| `WorkQueue` | Pengganti baris kartu statistik kosong. Grup: Perlu dicek (bukti bayar SUBMITTED, bukti pembelian menunggu), Menunggu Pembayaran (umur order), Siap Diproses, Sedang Diproses, Selesai hari ini. Setiap baris punya jumlah dan tautan aksi. |
| `OrderCard` (mobile) | Nomor order, nama pelanggan, total, status, umur/waktu, pelaksana, nomor resi. Seluruh kartu dapat ditekan ke detail. |
| `OrderTable` (desktop) | Kolom keputusan lebih dulu: Nomor order, Pelanggan, Total, Status, Umur/Waktu, Pelaksana, Resi. Filter status, tanggal, pencarian. Pagination nyata. Di bawah 768px menjadi kartu, tanpa scroll horizontal halaman. |
| `AmountBreakdown` | Subtotal menu, Total fee jastip, Total tagihan. Identik dengan storefront. Di detail order, tiap item menampilkan harga menu dan fee jastip per unit terpisah. |
| `PaymentReviewPanel` | Bukti bayar, nama pengirim, waktu, nominal, status payment. Tombol "Verifikasi Pembayaran" hanya aktif saat payment `SUBMITTED`. Tombol "Tolak Bukti Bayar" membuka dialog alasan wajib. Dialog konfirmasi menyebut receipt dan resi akan terbit setelah verifikasi. |
| `ReceiptResiPanel` | Sebelum verifikasi: state kosong "Receipt dan resi terbit setelah pembayaran diverifikasi." Sesudah verifikasi: nomor receipt, nomor resi, pratinjau PNG, tombol unduh, tautan tracking. |
| `AssignmentPanel` | Pelaksana aktif, sumber (`SELF`, `MANUAL_ASSIGN`, `POOL_CLAIM`), riwayat assignment. Tombol "Proses Sendiri" dan "Assign ke Re-Jastiper" hanya saat `READY_TO_PROCESS`. Dialog assign memilih Re-Jastiper aktif tenant; jika `allow_manual_assign` mati, tombol tampil dengan alasan. |
| `ProofUploader` | Unggah bukti pembelian dengan batas tipe/ukuran, state loading, pesan sukses/gagal. Peringatan: unggah bukti untuk order ini saja karena tampil di tracking customer. |
| `OrderActionBar` | Aksi sesuai status di PRD §5.1. Aksi terminal memakai dialog konfirmasi. Aksi Gagal/Kadaluarsa wajib alasan. Tidak ada tombol aksi untuk Super Admin. |
| `MenuEtalaseTable` | Tab Etalase Tenant: nama menu, Toko, harga katalog, fee jastip tenant (terpisah), ketersediaan, urutan, hapus dari etalase. Toggle ketersediaan punya label aksesibel. |
| `GlobalCatalogPicker` | Pencarian menu global, filter Toko/kategori, tombol "Tambahkan ke Etalase". Harga global hanya baca. |
| `CustomMenuForm` | Nama, deskripsi, kategori, harga, gambar, Toko opsional (atau berdiri sendiri), status. Validasi: nama wajib, harga minimal 0, Toko harus aktif. |
| `RejastiperManager` | Daftar Re-Jastiper: nama, email, nomor HP, status membership, jumlah assignment aktif. Tombol "Tambah/Undang Re-Jastiper", form email dan mode akun baru/akun yang sudah ada. Suspend/hapus ditolak 409 bila masih ada assignment aktif. |
| `QrisManager` | Kartu QRIS aktif dengan label, merchant, waktu aktif, pratinjau, tombol "Ganti QRIS". Form unggah gambar, label, nama merchant. Riwayat dengan tombol "Aktifkan Kembali". Catatan bahwa order lama memakai snapshot QRIS-nya. |
| `SettingsForm` | Bagian Profil & Branding, Fee Jastip (contoh hitung langsung: harga x qty + fee x qty), Fulfillment (assign manual, pool klaim), Alamat Storefront read-only. Simpan per bagian, peringatan perubahan belum tersimpan. |
| `PoolCard` | Nomor order, ringkasan item dan jumlah, catatan, waktu masuk pool. Nama dan nomor HP customer disembunyikan sebelum klaim. Tombol "Klaim Order". Jika 409, tampil pesan "Order sudah diklaim Re-Jastiper lain" dan muat ulang. |
| `RejastiperOrderDetail` | Header order, resi, receipt; item; kontak customer hanya setelah klaim/assign; aksi Mulai Proses dan unggah bukti. Tidak ada aksi verifikasi, selesai, gagal. |
| `PlatformTenantDetail` | Tab Profil, Domain, Anggota, QRIS, Monitoring. QRIS hanya metadata. Tombol aktifkan/suspend tenant. Tidak ada aksi order. |
| `ReadOnlyBanner` | Banner permanen di Super Admin monitoring/detail order: "Mode baca saja. Aksi order dilakukan Admin Jastiper tenant." |
| `StateBlock` | Dipakai untuk kosong, memuat, dan galat. Menyebut penyebab dan satu langkah berikutnya. Contoh: "Belum ada menu di etalase. Tambahkan menu dari katalog global atau buat menu custom." |

### 6.3 Dialog dan konfirmasi

- Verifikasi pembayaran: dialog konfirmasi singkat yang menyebut nominal dan bahwa
  receipt + resi akan dibuat.
- Tolak bukti bayar: textarea alasan wajib (maks 300 karakter), tombol destruktif
  "Tolak Bukti Bayar".
- Tandai Gagal/Kadaluarsa: textarea alasan wajib, peringatan bahwa status terminal
  tidak bisa diubah lagi.
- Assign/Reassign: pilih Re-Jastiper aktif, peringatan assignment lama dilepas.
- Ganti QRIS: konfirmasi, catatan order lama tidak berubah.
- Semua dialog dapat ditutup dengan Escape, mengembalikan fokus ke pemicu, dan
  memakai `role="dialog"` + `aria-modal="true"`.

---

## 7. Shell per Peran

### 7.1 Storefront

- Header ringkas: monogram/logo, nama tenant, tombol ganti tema terang/gelap,
  tautan "Lacak" dan "Akun".
- Halaman katalog: header brand lengkap (logo, deskripsi, kontak), pencarian,
  filter, grup per Toko, menu custom berdiri sendiri, bar keranjang sticky.
- Keranjang, checkout, order, tracking, dan akun memakai header dengan tombol
  kembali dan judul halaman.
- Tidak ada bottom tab bar agar bar keranjang dan CTA checkout tidak bertumpuk.

### 7.2 Admin Jastiper (`/admin/*`)

Sidebar desktop, dikelompokkan:

- **Operasional**: Dasbor, Order
- **Katalog & Tim**: Menu, Re-Jastiper
- **Pembayaran**: QRIS
- **Sistem**: Laporan, Pengaturan

Topbar memuat tombol ganti tema terang/gelap di samping aksi lain.

Mobile bottom nav: Dasbor, Order, Menu, Lainnya (sheet berisi Re-Jastiper, QRIS,
Laporan, Pengaturan).

### 7.3 Re-Jastiper (`/rejastiper/*`)

Sidebar desktop: Dasbor, Pool, Order Saya, Pindah Tenant.
Mobile bottom nav: Dasbor, Pool, Order, Tenant.
Topbar menampilkan nama tenant aktif, peran, dan tombol ganti tema. Pool hanya
tampil jika `allow_pool_claim` aktif; jika tidak, tampil info dan tautan ke Order
Saya.

### 7.4 Super Admin (`/super-admin/*`)

Sidebar desktop: Dasbor, Tenant, Domain, Toko, Katalog, Pengguna, Monitoring.
Mobile bottom nav: Dasbor, Tenant, Katalog, Lainnya.
Topbar menampilkan tombol ganti tema. Semua halaman monitoring memakai
`ReadOnlyBanner`. Tidak ada tombol verifikasi
pembayaran, ubah status order, assign, atau kelola QRIS tenant.

### 7.5 Auth

`/login`: kartu tunggal di tengah, logo platform, email, password, tombol "Masuk",
pesan galat setelah submit. `/select-tenant`: daftar kartu membership dengan nama
tenant, slug, peran, dan tombol "Pilih".

---

## 8. State, Keamanan Visual, dan Bahasa

### 8.1 State wajib

- **Kosong**: jelaskan kenapa kosong dan aksi berikutnya.
- **Memuat**: skeleton dengan label teks yang sesuai konteks (`aria-busy`), bukan
  kilau dekoratif. Tombol submit berubah menjadi loading dan nonaktif.
- **Galat**: sebut apa yang gagal dan sediakan tombol "Coba lagi"; untuk 401 arahkan
  ke login, 403 tampilkan pesan peran, 404 tampilkan pesan generik lintas tenant.
- **Tenant tidak tersedia** (404): halaman netral "Storefront tidak tersedia"
  tanpa membocorkan data tenant lain.
- **QRIS belum aktif**: storefront tetap dapat dilihat, tetapi checkout dikunci
  dengan pesan "Pemesanan belum dibuka".
- **Etalase kosong**: pesan jelas dan arah ke Admin.

### 8.2 Privasi dan isolasi

- Data pribadi customer di pool Re-Jastiper disamarkan sampai klaim berhasil.
- Bukti pembayaran hanya terlihat oleh Admin Jastiper tenant, pelaksana terkait,
  dan pemilik order. Bukti pembelian di tracking customer memakai peringatan privasi.
- Super Admin monitoring tidak menampilkan file bukti bayar atau bukti pembelian.
- Storefront tidak pernah menampilkan tautan ke tenant lain, daftar jastiper, atau
  pemilihan jastiper.

### 8.3 Format teks

- Uang: `Rp20.000`, tanpa desimal.
- Tanggal: `30 Des 2026, 14.05 WIB`; singkat di mobile: `30 Des, 14.05`.
- Nomor telepon tampil `0812-3456-7890`; saat dikirim ke server, normalisasi `+62`.
- Nomor order `ORD-20261230-000124`, receipt `RCP-20261230-206417`, resi
  `JST-20261230-482913`.
- Tulis "Admin Jastiper", "Re-Jastiper", "Super Admin", "Toko", "tenant",
  "storefront", "receipt", "resi". Jangan memakai "Admin Toko" atau "POS".
- Tidak ada emoji di UI. Tidak ada teks placeholder seperti "Lorem ipsum".
- Konten mockup adalah **data contoh** yang diberi label di setiap file; bukan
  klaim statistik atau testimoni.
- Receipt PNG, QRIS, dan gambar bukti tetap berupa aset terang di kedua tema.

---

## 9. Aksesibilitas

- Target WCAG 2.1 AA. Semua pasangan teks yang dipakai tercantum di §2.5 untuk
  tema terang dan gelap; token permukaan gelap ada di §2.6.
- Fokus terlihat: `outline: 2px solid var(--focus-ring); outline-offset: 2px`.
  Di sidebar gelap memakai `--sidebar-focus`.
- Semua aksi berupa `<button>` atau `<a href>`. Tidak ada `div` yang bisa diklik.
- Setiap input punya label terlihat; pesan galat terhubung dengan `aria-describedby`
  dan `aria-invalid`.
- Setiap gambar punya `alt`; gambar dekoratif `alt=""`. Ikon dekoratif
  `aria-hidden="true"`; tombol ikon saja punya `aria-label`.
- Status memakai teks + ikon; tidak mengandalkan warna.
- Dialog: fokus terkunci, Escape menutup, fokus kembali ke pemicu.
- Reduced motion dihormati.
- Judul halaman satu `h1`, hierarki heading tidak melompat.
- Tidak memakai `user-scalable=no` atau `maximum-scale=1`.
- Media memiliki dimensi atau `aspect-ratio` untuk mencegah layout shift.
- Mode terang dan gelap sama-sama wajib lulus AA, termasuk fokus terlihat,
  status, error, dan state nonaktif. Fokus di sidebar gelap memakai
  `--sidebar-focus`.
- Receipt PNG dan QRIS tetap di kanvas terang; tidak ada adaptasi warna yang
  menurunkan keterbacaan dokumen atau kemampuan pindai.

---

## 10. Keputusan dan Asumsi yang Sudah Disetujui

Tidak ada pertanyaan terbuka. Keputusan Bos (i13, i14, i15, 2026-12-30):
desain NOTA + mockup disetujui; asumsi D-02 sampai D-09 disetujui; `/admin/reports`
masuk MVP; dark mode wajib di MVP.

| ID | Status | Isi | Tindak lanjut desain |
|---|---|---|---|
| D-01 | DIPUTUSKAN (i14) | `/admin/reports` masuk MVP meski belum ada di `docs/PAGES.md` §7. | Tanda asumsi dihapus dari mockup, galeri, dan README. Route dan traceability dicantumkan sebagai MVP via D-01. |
| D-02 | DISETUJUI | Storefront memakai header ringkas + bar keranjang sticky, tanpa bottom tab bar. | Dipertahankan untuk MVP. |
| D-03 | DIPUTUSKAN (i15) | Dark mode wajib di MVP untuk storefront dan backoffice. | Token gelap lengkap ditambahkan di `tokens.ts` dan `tokens.css`; aturan tema di §1.3/§2.6; mockup varian gelap untuk layar utama. |
| D-04 | DISETUJUI | `primary_color` tenant diolah `resolveTenantBrand(hex, theme)`. | Algoritma mode terang dan gelap ada di `tokens.ts`; warna mentah tetap disimpan di tenant. |
| D-05 | DISETUJUI | Plus Jakarta Sans dan JetBrains Mono dimuat lewat `next/font/google`; mockup memakai WOFF2 lokal OFL. | Dipertahankan. |
| D-06 | DISETUJUI | Receipt PNG memakai kanvas acuan 720px dan tata letak struk. | Diselaraskan dengan `PrintReceipt`/`ReceiptPreview` saat implementasi. |
| D-07 | DISETUJUI | Custom domain di Super Admin read-only dan ditandai belum tersedia di MVP. | Dipertahankan. |
| D-08 | DISETUJUI | Pool Re-Jastiper hanya menampilkan ringkasan item, catatan, dan waktu; tanpa nama/HP/alamat customer. | Dipertahankan. |
| D-09 | DISETUJUI | Laporan Admin Jastiper berisi ringkasan order dan performa Re-Jastiper. | Ikut masuk MVP bersama D-01. |
| D-10 | DISETUJUI (i13) | NOTA dan mockup menjadi dasar implementasi `packages/ui`, storefront, dan dashboard baru. | Implementasi mengikuti token dan aturan di dokumen ini. |

---

## 11. Katalog Mockup dan Traceability

Indeks lengkap, peta route, user story PRD, dan state ada di
[`design/README.md`](design/README.md). Mockup statis ada di `design/mockups/`.

- `design/mockups/index.html`: galeri semua layar.
- `design/mockups/design-system.html`: spesimen token, tipografi, komponen, status.
- `design/mockups/storefront-*.html`: layar customer mobile-first.
- `design/mockups/admin-*.html`: layar Admin Jastiper, termasuk `admin-reports.html`
  untuk route MVP `/admin/reports` (D-01).
- `design/mockups/rejastiper-*.html`: layar Re-Jastiper.
- `design/mockups/super-admin-*.html`: layar Super Admin.
- `design/mockups/receipt-template.html` dan `receipt-sample.png`: pratinjau receipt.
- `design/mockups/backoffice-login.html`, `select-tenant.html`: auth dan pemilihan tenant.
- `design/mockups/*-dark.html`: varian mode gelap untuk katalog, keranjang, checkout,
  tracking verify/detail, dasbor Admin Jastiper, laporan Admin Jastiper, dasbor dan
  pool Re-Jastiper, dasbor Super Admin, dan monitoring Super Admin.

Setiap file memakai `data-surface` yang sesuai, token dari
`packages/ui/src/design-system/tokens.css`, dan stylesheet mockup. Tombol dan
tautan pada mockup adalah spesifikasi visual; flow utama (katalog ke keranjang ke
checkout ke order ke tracking) saling tertaut antar file.

---

## 12. Catatan Implementasi Reset

- `packages/ui/src/design-system/tokens.ts` dan `tokens.css` adalah sumber token.
- Aplikasi storefront (pengganti `apps/pos`) memakai `data-surface="storefront"`
  dan variabel brand tenant hasil `resolveTenantBrand(primary_color, theme)`.
- `apps/dashboard` memakai `data-surface="backoffice"` untuk semua area admin,
  Re-Jastiper, dan Super Admin.
- Tema dipasang lewat `data-theme="light" | "dark"` pada elemen permukaan. Simpan
  preferensi pengguna, hormati `prefers-color-scheme` sebagai default, dan hindari
  render awal dengan tema salah. Toggle tema ada di header storefront dan topbar
  backoffice.
- Receipt PNG dirender dengan template terang yang sama untuk kedua tema. QRIS
  ditampilkan pada kartu putih di kedua tema.
- Hapus token konsep POS resto saat reset. Jangan mencampur token lama dengan NOTA.
- Setelah reset, harness design perlu memeriksa token NOTA terang dan gelap,
  kontras AA kedua tema, katalog mockup termasuk varian gelap, dan halaman baru,
  bukan daftar komponen POS lama.
- Halaman `/admin/reports` masuk MVP via D-01 dan perlu ditambahkan ke route
  manifest serta daftar halaman pengujian.
- Komponen lama yang masih relevan secara konsep boleh dipertahankan hanya jika
  kontraknya diganti ke PRD baru; komponen khusus POS resto (aturan tier,
  override, printer, dan sejenisnya) dihapus.
