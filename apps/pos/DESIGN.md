# DESIGN.md — Jastip POS

**Theme**: **Shopping Friendly • Casual • Easy to Use • Not Stiff**  
**App**: POS (toko-*.jastip.com) — multi-tenant via subdomain  
**Audience**: Kasir, Staff toko — high-speed order taking  
**Version**: 2.1 (App-specific from root DESIGN.md v2.1)  
**Last Updated**: 2026-12-30

---

## 1. POS-Specific Principles

| Prinsip | Ekspresi POS |
|---------|-------------|
| **Speed first** | Large touch targets (56-64px), minimal clicks, keyboard shortcuts |
| **Always visible cart** | Sidebar (desktop) / bottom sheet (mobile) — never hidden |
| **Money is king** | Prices prominent, totals bold, fee visible, change calculated |
| **Offline-ready feel** | Optimistic UI, local cart persistence, sync indicator |
| **Thermal print ready** | Receipt preview matches 58mm/80mm output exactly |

---

## 2. Layout & Shell

### Top Bar (h-16 / 64px)
- Background: `--card` (white), border-bottom: `--border`
- Left: Logo + tenant name (readonly, dari subdomain)
- Center: Page title "Buat Pesanan Baru"
- Right: User name + role badge + logout
- Sticky top-0, z-10

### Sidebar Cart (w-72 / 288px desktop, bottom sheet mobile)
- **Always visible** on desktop (lg:flex)
- Background: `--card` (white), border-left: `--border`
- Sections: Restaurant Selector → Cart Items → Totals → Pay Button
- Mobile: Fixed bottom sheet (max-h-[60vh]), drag handle, swipe down to dismiss

### Menu Area (flex-1)
- Background: `--background` (warm cream)
- Padding: `p-4 lg:p-6`
- Max-width: `max-w-7xl` centered
- Search + Category filter sticky top

---

## 3. POS-Specific Components

### MenuCard (Touch-Optimized)
```
┌────────────────────────────────────┐
│ Nasi Goreng Spesial        [+]     │  ← Name + Add button (48px)
│ Nasi goreng + telur + ayam         │  ← Description (1 line clamp)
│ Rp 25.000        +Rp 2.500         │  ← Price + Jastip fee (orange)
└────────────────────────────────────┘
- Full card clickable (add to cart)
- Min height: 100px (comfortable touch)
- Hover: lift 2px + shadow-warm-sm
- Press: scale(0.98) + shadow shrink
- Add button: 48×48px, primary teal, plus icon
- Price: 18px font-mono tabular-nums font-semibold
- Fee: badge outline orange, 12px
```

### CartItem (Sidebar)
```
┌────────────────────────────────────┐
│ Nasi Goreng Spesial                │
│ Rp 25.000 x 2            [-] 2 [+] │  ← Qty controls (44px each)
│                      [🗑]          │  ← Remove
└────────────────────────────────────┘
- Compact: 56px height
- Qty buttons: 44×44px, ghost, minus/plus icons
- Remove: 44×44px, ghost, red on hover
- Price per item shown
```

### OrderSummary (Sidebar Bottom)
```
┌────────────────────────────────────┐
│ Subtotal          Rp 73.000        │
│ Jastip Fee (10%)  Rp 7.300  🍊     │  ← Orange highlight
│ Ongkir            Rp 5.000         │
│ ────────────────────────────────── │
│ TOTAL             Rp 85.300        │  ← 24px bold teal
│                                  │
│ [      Bayar & Cetak Struk      ]  │  ← Full width, 56px, primary
└────────────────────────────────────┘
- Sticky bottom in sidebar
- Fee in orange (accent) — ONLY place orange appears
- Total: 24px, font-mono, tabular-nums, font-bold, text-primary
- Pay button: 56px height, large touch target
```

### CustomerForm (Right Panel / Mobile Modal)
```
┌────────────────────────────────────┐
│ Detail Pelanggan                   │
├────────────────────────────────────┤
│ Nama pelanggan      [Budi_______]  │
│ No. WhatsApp        [0812______]   │
│ Alamat              [Jl. Sudirman] │
├────────────────────────────────────┤
│ Ongkir (Rp)         [5000_______]  │
│ Pembayaran          [Tunai ▼]      │
│ Catatan             [____________]  │  ← textarea
└────────────────────────────────────┘
- Input height: 48px minimum
- Labels: 14px medium, sentence case
- Select: native-style, full width
```

### ReceiptPreview (Thermal 58mm/80mm)
```
┌────────────────────────────────────┐  ← 320px max (58mm ≈ 320px @ 96dpi)
│       JASTIP POS                   │
│    toko-demo.jastip.com            │
│    Jl. Contoh No. 123, Jakarta     │
│    Telp: 021-1234567               │
├────────────────────────────────────┤
│ No. Struk: TRX-20250115-A1B2       │
│ Tanggal: 15 Jan 2025 14:30         │
│ Kasir: Kasir Demo                  │
│ Pelanggan: Budi Santoso            │
├────────────────────────────────────┤
│ Nasi Goreng Spesial                │
│ 2 x Rp 25.000          Rp 50.000   │
│ Es Teh Manis                       │
│ 1 x Rp 5.000           Rp 5.000    │
│ Ayam Goreng                        │
│ 1 x Rp 18.000          Rp 18.000   │
├────────────────────────────────────┤
│ Subtotal                Rp 73.000  │
│ Jastip Fee (10%)        Rp 7.300   │  ← Orange
│ Ongkir                  Rp 5.000   │
├────────────────────────────────────┤
│ TOTAL                   Rp 85.300  │  ← Bold, larger
├────────────────────────────────────┤
│ Bayar (Tunai)           Rp 100.000 │
│ Kembalian               Rp 14.700  │
├────────────────────────────────────┤
│   Terima kasih telah berbelanja!   │
│   Simpan struk sebagai bukti       │
│   Keluhan: 0800-123-4567           │
│                                    │
│        [QR Code / Checkmark]       │
└────────────────────────────────────┘
- Font: JetBrains Mono throughout
- Print CSS: @media print { @page { size: 58mm auto; margin: 0; } }
- No browser headers/footers
- Auto-cut marker (dashed line) for thermal printer
```

---

## 4. Page Flow

### New Order (Default)
```
┌─────────────────────────────────────────────────────────────┐
│ Top Bar: Logo | "Buat Pesanan Baru" | User                 │
├──────────────────────────┬──────────────────────────────────┤
│                          │ Search [____] [Kategori ▼]       │
│                          ├──────────────────────────────────┤
│      Menu Grid           │ Makanan Berat                     │
│   (2-3 cols, cards)      │ ┌─────────┐ ┌─────────┐          │
│                          │ │Nasi Gor.│ │Ayam Gor.│          │
│                          │ │ Rp 25K  │ │ Rp 18K  │          │
│                          │ │  [+]    │ │  [+]    │          │
│                          │ └─────────┘ └─────────┘          │
│                          ├──────────────────────────────────┤
│                          │ Minuman                           │
│                          │ ┌─────────┐ ┌─────────┐          │
│                          │ │Es Teh   │ │Es Jeruk │          │
│                          │ │ Rp 5K   │ │ Rp 8K   │          │
│                          │ │  [+]    │ │  [+]    │          │
│                          │ └─────────┘ └─────────┘          │
├──────────────────────────┼──────────────────────────────────┤
│ Cart Sidebar (sticky)    │ Detail Pelanggan (card)          │
│ ┌──────────────────────┐ │ ┌────────────────────────────┐  │
│ │ Restoran [Warung ▼]  │ │ │ Nama    [Budi________]     │  │
│ ├──────────────────────┤ │ │ HP      [0812________]     │  │
│ │ Nasi Goreng    [-]2[+]│ │ │ Alamat  [Jl. Sudirman__]   │  │
│ │ Es Teh         [-]1[+]│ │ ├────────────────────────────┤  │
│ ├──────────────────────┤ │ │ Ongkir  [5000]  Bayar[Tunai] │  │
│ │ Subtotal    Rp 73.000│ │ │ Catatan [_______________]    │  │
│ │ Fee         Rp 7.300 │ │ └────────────────────────────┘  │
│ │ Ongkir      Rp 5.000 │ ├────────────────────────────────┤  │
│ │ ───────────────────  │ │ Ringkasan Pesanan              │  │
│ │ TOTAL      Rp 85.300 │ │ │ Subtotal      Rp 73.000      │  │
│ │                        │ │ │ Jastip Fee    Rp 7.300  🍊 │  │
│ │ [ Bayar & Cetak ]    │ │ │ Ongkir        Rp 5.000       │  │
│ └──────────────────────┘ │ │ ──────────────────────────  │  │
│                          │ │ TOTAL         Rp 85.300      │  │
│                          │ └────────────────────────────┘  │
└──────────────────────────┴──────────────────────────────────┘
```

### Mobile Layout (< lg)
- Menu: Full width, single column cards
- Cart: Bottom sheet (drag handle), covers menu when open
- Customer form: Modal (full screen on mobile)
- Receipt: Full screen preview, print button

---

## 5. Color Usage (POS)

| Context | Color | Rule |
|---------|-------|------|
| Primary CTA (Pay) | `--primary` (warm teal) | **Only Pay button** |
| Add to cart | `--primary` (warm teal) | MenuCard + button |
| Jastip Fee / Money highlight | `--accent-hover` (sunny orange) | **Only fee, totals, change** |
| Success (paid) | `--success` (green) | Status badge, toast |
| Warning (pending) | `--warning` (amber) | Status badge |
| Error (failed) | `--destructive` (red) | Error toast, void |
| Background | `--background` (cream) | Page ground |
| Cards/Surfaces | `--card` (white) | Menu cards, panels |

> **Critical**: Orange appears **ONLY** on Jastip fee, order totals, and change amount. Never on badges, icons, borders elsewhere. Use accent-700 `#c2410c` when orange sits behind white text (AA 5.18:1); reserve `#f97316` for surfaces/highlights paired with dark slate text.

---

## 6. Touch Targets (POS Critical)

| Element | Minimum | Comfortable |
|---------|---------|-------------|
| MenuCard tap area | 48×48px | **100×100px** (full card) |
| Add to cart button | 48×48px | **48×48px** |
| Cart qty buttons | 44×44px | **48×48px** |
| Remove button | 44×44px | **48×48px** |
| Pay button | 48×48px | **56×full-width** |
| Input fields | 48px height | **52px height** |
| Select dropdown | 48px height | **52px height** |

---

## 7. Keyboard Shortcuts (POS)

| Key | Action |
|-----|--------|
| `F1` | Focus search |
| `F2` | Focus customer name |
| `F3` | Open cart (mobile) |
| `Enter` | Add selected menu to cart |
| `Escape` | Close modal / dismiss bottom sheet |
| `Ctrl+Enter` | Process payment |
| `Arrow Up/Down` | Navigate menu grid |

---

## 8. Responsive Behavior

| Breakpoint | Behavior |
|------------|----------|
| `< 640px` (mobile) | Cart → bottom sheet. Menu 1 col. Customer form → full modal. Receipt full screen. |
| `640-1024px` (tablet) | Cart sidebar visible. Menu 2 col. Customer form right panel. |
| `≥ 1024px` (desktop) | Full 3-panel: Menu | Cart | Customer. |

---

## 9. Print Styles (Thermal Receipt)

```css
/* globals.css - POS specific */
@media print {
  @page {
    size: 58mm auto;  /* or 80mm auto */
    margin: 0;
  }
  
  .no-print { display: none !important; }
  
  .receipt-container {
    width: 100%;
    max-width: none;
    padding: 0;
    font-family: 'JetBrains Mono', monospace;
    font-size: 12px;
    line-height: 1.4;
  }
  
  /* Auto-cut marker */
  .receipt-cut::after {
    content: '';
    display: block;
    border-top: 2px dashed #000;
    margin: 8px 0;
  }
}
```

---

## 10. Accessibility (Non-negotiable)

- [ ] All interactive: **56×56px minimum** (POS = larger targets)
- [ ] Focus visible: `--ring` (warm teal) 2px, offset 2px
- [ ] Semantic HTML: `<main>`, `<aside role="complementary">`, `<section>`
- [ ] ARIA: `aria-live="polite"` on cart total updates
- [ ] Color contrast: WCAG AA (4.5:1 text, 3:1 UI)
- [ ] Keyboard: All actions accessible, shortcuts documented
- [ ] Screen reader: Cart changes announced, status updates polite
- [ ] Reduced motion: `prefers-reduced-motion` disables press scale

---

## 11. Component Inventory (POS-Specific)

| Component | Status | Location |
|-----------|--------|----------|
| `MenuCard` | 🟡 To build | `apps/pos/src/components/MenuCard.tsx` |
| `CartSidebar` | 🟡 To build | `apps/pos/src/components/CartSidebar.tsx` |
| `CartItem` | 🟡 To build | `apps/pos/src/components/CartItem.tsx` |
| `OrderSummary` | 🟡 To build | `apps/pos/src/components/OrderSummary.tsx` |
| `CustomerForm` | 🟡 To build | `apps/pos/src/components/CustomerForm.tsx` |
| `ReceiptPreview` | 🟡 To build | `apps/pos/src/components/ReceiptPreview.tsx` |
| `CategoryFilter` | 🟡 To build | `apps/pos/src/components/CategoryFilter.tsx` |
| `PaymentModal` | 🟡 To build | `apps/pos/src/components/PaymentModal.tsx` |

---

## 12. Storybook Stories (POS)

Run: `pnpm run storybook:pos` (port 6008)

| Story | Description |
|-------|-------------|
| `POS/Layout/POSLayout` | Full POS shell with menu grid, cart sidebar, customer form |
| `POS/Layout/ReceiptPreview` | Thermal receipt preview (58mm/80mm) with print |
| `POS/MenuGrid/Default` | Responsive menu card grid |
| `POS/MenuGrid/CategorySections` | Grouped by category with sticky headers |
| `POS/CartSidebar/Default` | Cart with items, totals, pay button |
| `POS/CartSidebar/Empty` | Empty cart state with illustration |
| `POS/CartSidebar/MobileBottomSheet` | Mobile bottom sheet variant |
| `POS/CartItem/Default` | Cart item with qty controls |
| `POS/MenuCard/Default` | Menu card with price, fee, add button |
| `POS/MenuCard/WithAddon` | Menu card with addon selection |
| `POS/OrderSummary/Default` | Subtotal, fee (orange), ongkir, total |
| `POS/CustomerForm/Default` | Customer inputs + payment select |
| `POS/ReceiptPreview/Print` | Print-ready thermal receipt |

---

## 13. Quick Reference (Tailwind Classes)

```tsx
// POS Page background
<div className="min-h-screen bg-background flex">

// Cart Sidebar (desktop)
<aside className="w-72 bg-white border-l border-cream-200 flex flex-col hidden lg:flex">

// Menu Card (touch optimized)
<button className="p-4 min-h-[100px] w-full text-left hover:shadow-warm-sm hover:-translate-y-0.5 
  active:scale-[0.98] active:shadow-none transition-all duration-150 
  rounded-xl border border-cream-200 bg-white group">

// Add to cart button (48px)
<Button size="icon" className="h-12 w-12 rounded-lg" aria-label="Tambah ke keranjang">

// Cart Item qty button (44px)
<Button variant="ghost" size="icon" className="h-11 w-11 p-0">

// Order Summary - Fee (orange)
<div className="flex justify-between text-sm text-orange-600">
  <span>Jastip Fee (10%)</span>
  <span className="font-medium tabular-nums">Rp 7.300</span>
</div>

// Order Summary - Total (primary, large)
<div className="flex justify-between text-xl font-bold text-primary tabular-nums">
  <span>TOTAL</span>
  <span>Rp 85.300</span>
</div>

// Pay button (56px, full width)
<Button variant="default" size="lg" className="w-full h-14 text-lg">
  Bayar & Cetak Struk
</Button>

// Receipt preview (thermal width)
<div className="max-w-[320px] mx-auto font-mono text-sm leading-relaxed print:max-w-none">

// Print styles
@media print {
  .no-print { display: none !important; }
  @page { size: 58mm auto; margin: 0; }
}
```

---

## 14. Anti-Patterns (POS Specific)

| ❌ Jangan | ✅ Friendly Alternative |
|-----------|------------------------|
| Small touch targets (32px) | **48-56px minimum**, 56-64px comfortable |
| Hidden cart (hamburger menu) | **Always visible sidebar** / bottom sheet |
| Blue "Pay" button | **Warm teal** — friendly, not clinical |
| Orange everywhere | **Only on fee/total/change** — money moments |
| Dense menu list | **Card grid** with generous touch areas |
| No fee visibility | **Fee shown per item + in summary** (transparency) |
| Generic "Submit" | **"Bayar & Cetak Struk"** — specific action |
| Browser print dialog for receipt | **Thermal CSS** → direct print to 58mm/80mm |
| Loading spinner on add | **Optimistic add** — instant cart update |

---

## 15. Tenant Resolution (Critical)

POS runs on subdomain: `toko-{slug}.jastip.com`

```typescript
// middleware.ts or layout.tsx
const tenantSlug = headers().get('host')?.split('.')[0]?.replace('toko-', '');
// Validate against database
// Set tenant context for API calls
// Show tenant name in top bar (read-only)
```

- No tenant switcher in POS (fixed per subdomain)
- Tenant name displayed in top bar + sidebar header
- All API calls scoped to tenant automatically

---

*Last updated: 2026-12-30 | Based on root DESIGN.md v2.1 | For POS (toko-*.jastip.com)*