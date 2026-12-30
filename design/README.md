# Visual Design — Jastip

Mockup visual statis untuk alur utama Jastip. Ini **bukan file Figma**; SVG di
folder ini adalah artefak desain yang versioned bersama kode, bisa dibuka di
browser/editor apa pun, dan dipakai sebagai acuan implementasi + review.

- Design system: [`../DESIGN.md`](../DESIGN.md)
- Rule komponen: [`../packages/ui/UI_RULES.md`](../packages/ui/UI_RULES.md)
- Token: [`../packages/ui/src/design-system/tokens.ts`](../packages/ui/src/design-system/tokens.ts)
- Katalog komponen hidup: `pnpm storybook:ui` (port 6006)

## Layar

| Mockup | Layar | Route acuan | Highlight |
|---|---|---|---|
| [`mockups/pos-new-order.svg`](mockups/pos-new-order.svg) | POS — Pesanan Baru | `apps/pos` `/` | Katalog menu 3 kolom, tab kategori pill, cart sidebar 288px, total + biaya jastip, CTA `Buat Pesanan` |
| [`mockups/dashboard-overview.svg`](mockups/dashboard-overview.svg) | Dashboard — Ringkasan Toko | `apps/dashboard` `/dashboard` | Sidebar 256px, topbar 64px, 4 KPI, grafik omzet 7 hari, pesanan terbaru, tabel toko aktif |
| [`mockups/dashboard-tenants.svg`](mockups/dashboard-tenants.svg) | Dashboard — Daftar Toko | `apps/dashboard` `/tenants` | Toolbar cari/filter, tabel tenant dengan badge status, pagination, CTA `Tambah Toko` |
| [`mockups/login.svg`](mockups/login.svg) | Halaman Masuk | `apps/dashboard` / `apps/pos` `/login` | Panel brand teal, form email/password 48px, CTA `Masuk ke Dasbor` |

## Palet dan aturan yang dipakai

Semua warna mockup diambil dari token v2.1 dengan pasangan kontras WCAG AA:

| Peran | Hex | Pasangan teks |
|---|---|---|
| Page background (cream-50) | `#fefcf7` | slate-900 `#0f172a` (17.4:1) |
| Surface / secondary | `#fdf8f0` | slate-900 |
| Card | `#ffffff` | slate-900 |
| Border | `#f5ebe0` / `#e8dcc8` | — |
| Primary action | `#0f766e` (primary-700) | putih (5.47:1) |
| Primary hover | `#115e59` (primary-800) | putih |
| Accent / jastip fee | `#c2410c` (accent-700) | putih (5.18:1) |
| Accent surface | `#ffedd5` / `#f97316` | slate-900 (≥ 4.5:1) |
| Success | `#15803d` (success-700) | putih (5.02:1) |
| Warning | `#b45309` (warning-700) | putih (5.02:1) |
| Error / destructive | `#dc2626` (error-600) | putih (4.83:1) |
| Helper / muted text | `#64748b` (slate-500) | cream-50 (4.64:1) |

- Radius: card `20px`, tombol/input `10px`, pill `full`.
- Shadow: soft slate `0 2px 4px rgb(15 23 42 / 0.07)` dan `0 12px 24px rgb(15 23 42 / 0.10)`.
- Tipografi: IBM Plex Sans; angka/struk: JetBrains Mono.
- Touch target minimum 48px; ikon outline (`lucide-react`) di implementasi.

## Aturan file

- SVG statis: tanpa `<script>`, tanpa aset eksternal, `viewBox 0 0 1440 900`.
- Jangan menaruh token warna baru di sini; ubah `tokens.ts`/`DESIGN.md` lalu
  samakan mockup.
- Verifikasi: `pnpm harness --only=design` memeriksa keberadaan mockup, XML
  valid, referensi di `DESIGN.md`, sinkronisasi versi dokumen, inventory
  komponen, dan kontras token.
- Kalau layar berubah, update mockup + `UI_RULES.md` + harness check terkait.
