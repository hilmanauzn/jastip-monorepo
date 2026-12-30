# @jastip/ui — UI Rules & Design System Guidelines

**Version**: 2.1  
**Last Updated**: 2026-12-30  
**Theme Direction**: **Shopping Friendly • Casual • Easy to Use • Not Stiff**  
**Source of Truth**: This file + `design-system/tokens.ts` + `DESIGN.md` (root) + visual mockups in `design/mockups/`

---

## 0. Theme Direction (NEW)

### Brand Personality
| Attribute | Expression |
|-----------|------------|
| **Shopping Friendly** | Warm, inviting, retail-native — feels like a modern POS/shop app, not enterprise software |
| **Casual** | Rounded corners, generous breathing room, friendly copy, no stiff grids |
| **Easy to Use** | Obvious affordances, minimal cognitive load, progressive disclosure, smart defaults |
| **Not Stiff** | No rigid enterprise patterns, no unnecessary density, personality in micro-interactions |

### Visual Language
- **Colors**: Warm teal primary (`primary-700` #0f766e for white-text actions), sunny accent (orange), cream backgrounds — not cold corporate blue/gray
- **Shapes**: Rounded-xl/2xl cards, pill buttons, soft avatar rings — approachable geometry
- **Space**: Generous padding (scale 6-8 base), room to breathe — not cramped
- **Motion**: Gentle spring (200-300ms), bouncy press feedback, no mechanical linear easing
- **Typography**: IBM Plex Sans with relaxed line-height (1.6), sentence case everywhere, friendly weights
- **Illustrations**: Hand-drawn style for empty states, friendly icons — not sterile outlines

### Interaction Principles
| Principle | Implementation |
|-----------|----------------|
| **Obvious** | Buttons look pressable, inputs look fillable, cards look tappable |
| **Forgiving** | Undo toasts, confirmation for destructive, auto-save drafts |
| **Responsive** | Instant feedback (<100ms) on every interaction |
| **Progressive** | Show basics first, advanced on demand (collapsible sections) |
| **Smart Defaults** | Pre-fill from context, remember last selection, sensible presets |

---

## 1. Design Tokens (Single Source)

All design values come from `design-system/tokens.ts`. **Never hardcode** colors, spacing, radius, shadows, or typography values in components.

```typescript
// Import tokens
import { colors, borderRadius, spacing, shadows, typography, transitions, breakpoints } from '../design-system/tokens';

// Usage in Tailwind config (tailwind.config.ts) or CSS variables
// Components use Tailwind classes that map to these tokens
```

### 1.1 Color Palette (UPDATED: Warm & Friendly)

| Category | Token | Hex | Usage |
|----------|-------|-----|-------|
| **Primary** | `colors.primary[700]` | `#0f766e` (teal-700) | **One primary action per screen** — warm, retail-friendly; AA with white text (5.47:1) |
| **Primary Ring / Decor** | `colors.primary[600]` | `#0d9488` (teal-600) | Focus ring and decorative teal (not behind white body text) |
| **Primary Light** | `colors.primary[100]` | `#ccfbf1` | Primary backgrounds, hover states |
| **Accent Text/Action** | `colors.accent[700]` | `#c2410c` (orange-700) | **Jastip fee text, cart/order total, white-text accent buttons** — AA with white (5.18:1) |
| **Accent Surface** | `colors.accent[500]` | `#f97316` (orange-500) | Highlight/surface pair with dark `accent-foreground` (never white text) |
| **Accent Light** | `colors.accent[100]` | `#ffedd5` | Accent backgrounds, badges |
| **Background** | `colors.cream[50]` | `#fefcf7` | Page background — warm cream, not cold gray |
| **Surface** | `colors.cream[100]` | `#fdf8f0` | Secondary backgrounds, cards in lists |
| **Card** | `white` | `#ffffff` | Cards, modals, dropdowns — clean white |
| **Border** | `colors.cream[200]` | `#f5ebe0` | Dividers, input borders — warm border |
| **Border Strong** | `colors.cream[300]` | `#e8dcc8` | Focus rings, active states |
| **Text Primary** | `colors.slate[900]` | `#0f172a` | Main text — soft black, not harsh |
| **Text Secondary** | `colors.slate[600]` | `#475569` | Body text |
| **Text Muted** | `colors.slate[500]` | `#64748b` | Helper text, labels, placeholders — AA on cream (4.64:1); `slate[400]` only for non-essential decoration |
| **Success** | `colors.success[700]` | `#15803d` | Success states, paid, delivered — AA with white (5.02:1) |
| **Success Light** | `colors.success[100]` | `#dcfce7` | Success backgrounds |
| **Warning** | `colors.warning[700]` | `#b45309` | Warning, pending — AA with white (5.02:1) |
| **Warning Light** | `colors.warning[100]` | `#fef3c7` | Warning backgrounds |
| **Error** | `colors.error[600]` | `#dc2626` | Errors, destructive — AA with white (4.83:1) |
| **Error Light** | `colors.error[100]` | `#fef2f2` | Error backgrounds |

> **Migration from v1.0**: Blue-600 → Teal-700 action (warmer, accessible), Gray-50 → Cream-50 (warmer), Neutral → Slate (softer text). v2.1 raises action/text contrast to WCAG AA: primary-700, accent-700 on white, success-700, warning-700, muted slate-500. Verified by `pnpm harness --only=design`.

### 1.2 Color Rules (Hard)

| Rule | Description |
|------|-------------|
| **C-01** | Primary button: **max 1 per screen**. Not every button is primary. |
| **C-02** | Accent orange: **only for cart/jastip/order total**. White text on orange requires accent-700 `#c2410c`; `#f97316` is a surface paired with dark text. Not for badges, icons, borders everywhere. |
| **C-03** | No default gradients (blue-purple, purple-pink, etc.). Gradients only with brand justification. |
| **C-04** | No glassmorphism/backdrop-blur as default style. Solid backgrounds + 1px warm borders. |
| **C-05** | Dark mode: not default. Only if brand requires. Use `ThemeProvider` for toggle. |
| **C-06** | Status colors: semantic only (success=green, warning=amber, error=red, info=blue). |
| **C-07** | **Warmth first**: Prefer cream/slate over gray, teal over blue, orange over red for accents. |

### 1.3 Radius Scale (UPDATED: Friendlier)

| Token | Value | Usage |
|-------|-------|-------|
| `borderRadius.sm` | 6px | Small elements (badges, pills, checkboxes) — **was 4px** |
| `borderRadius.md` | 10px | Inputs, selects, buttons, badges — **was 6px** |
| `borderRadius.lg` | 14px | Cards, tables, dropdowns — **was 8px** |
| `borderRadius.xl` | 20px | Modals, main panels — **was 12px** |
| `borderRadius.2xl` | 28px | **Main modal/panel, hero sections** — **was 16px** |
| `borderRadius.full` | 9999px | Avatars, status pills, fab buttons |

**Rule R-01**: Use tokens via Tailwind (`rounded-md`, `rounded-lg`, etc.). Never arbitrary values. **Rounder = friendlier**.

### 1.4 Spacing Scale (UPDATED: Generous Base = 6px)

```
0, 1(6px), 2(12px), 3(18px), 4(24px), 5(30px), 6(36px), 8(48px), 10(60px), 12(72px), 16(96px), 20(120px), 24(144px)
```

**Rule R-02**: Base unit **6px** (was 4px). More breathing room = less cognitive load. Use scale for padding, margin, gap.

### 1.5 Shadows (UPDATED: Soft & Layered)

| Token | Value | Usage |
|-------|-------|-------|
| `shadows.sm` | `0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.06)` | Default cards, input focus — **softer** |
| `shadows.md` | `0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 6px -2px rgb(15 23 42 / 0.06)` | Modals, dropdowns, popovers — **layered, not heavy** |
| `shadows.lg` | `0 12px 24px -4px rgb(15 23 42 / 0.1), 0 4px 12px -4px rgb(15 23 42 / 0.06)` | **Rare**: major overlays, mobile sheets |
| `shadows.none` | `none` | Most elements |

**Rule R-03**: Shadows are **warm** (slate-based, not pure black), **soft** (low opacity), **layered** (two layers). No harsh drop shadows.

### 1.6 Typography (UPDATED: Relaxed & Readable)

| Token | Value |
|-------|-------|
| Font Sans | `IBM Plex Sans, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` |
| Font Mono | `JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` |
| Line Height | tight: 1.3, normal: 1.6, relaxed: 1.8 — **more relaxed** |
| Weights | normal: 400, medium: 500, semibold: 600, bold: 700 |

**Rules**:
- **R-04**: Headings: `font-semibold tracking-tight`, **sentence case**, friendly size clamp.
- **R-05**: Labels: `font-medium`, **sentence case**. **No uppercase with wide tracking**.
- **R-06**: All numbers/currency/IDs: `font-mono tabular-nums`.
- **R-07**: No em dash (—) in headlines. Use comma or period.
- **R-08**: **Body text min 15px** (was 14px) for readability. Line-height 1.6.

### 1.7 Transitions (UPDATED: Springy & Natural)

| Token | Value | Usage |
|-------|-------|-------|
| `transitions.fast` | `150ms cubic-bezier(0.34, 1.56, 0.64, 1)` | Hover, focus — **springy** |
| `transitions.normal` | `200ms cubic-bezier(0.34, 1.56, 0.64, 1)` | Open/close — **gentle overshoot** |
| `transitions.slow` | `300ms cubic-bezier(0.34, 1.56, 0.64, 1)` | Complex transitions, sheets |

**Rule R-09**: **Cubic-bezier(0.34, 1.56, 0.64, 1)** = gentle spring. No linear, no harsh ease-in-out. No infinite animations.

### 1.8 Breakpoints (Mobile-First)

```typescript
sm: 640px, md: 768px, lg: 1024px, xl: 1280px, 2xl: 1536px
```

**Rule R-10**: Mobile-first. Table → card view on `< md`. Sidebar → drawer on `< lg`. Touch targets **min 48x48px** on mobile.

---

## 2. Component Architecture

### 2.1 Pattern (All Components)

```tsx
// 1. Variants via CVA
const componentVariants = cva(baseClasses, {
  variants: { variant: {...}, size: {...} },
  defaultVariants: { variant: 'default', size: 'default' }
});

// 2. ForwardRef + Polymorphic (asChild)
const Component = forwardRef<HTMLDivElement, ComponentProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'div';
    return <Comp className={cn(componentVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);

// 3. Props = HTML Props + VariantProps + Custom Props
interface ComponentProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof componentVariants> {
  customProp?: string;
}
```

### 2.2 Required Props for Interactive Components

| Prop | Purpose | Required |
|------|---------|----------|
| `className` | Extend styles | Yes (pass through) |
| `asChild` | Polymorphic (Radix Slot) | Yes for Button, Link |
| `disabled` | Native disabled | Yes |
| `loading` | Async state (Button) | For async actions |
| `error` | Validation error (Input/Select) | For forms |
| `helperText` | Helper text (Input/Select) | Optional |

### 2.3 Accessibility (Non-Negotiable)

| Requirement | Implementation |
|-------------|----------------|
| Focus visible | `focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-white` on all interactive |
| ARIA labels | `aria-label` for icon-only buttons; `aria-describedby` for errors/helpers |
| Semantic HTML | `<button>` for actions, `<a>` for navigation, `<label>` for inputs |
| Color contrast | WCAG AA (4.5:1 text, 3:1 UI) — test with `antislop-human` contrast checker |
| Keyboard | All interactive reachable via Tab; Enter/Space activates; Escape closes |
| Screen reader | Live regions for toasts; proper heading hierarchy |
| Touch targets | **Min 48x48px** on mobile (Rule R-10) |

### 2.4 Personality in Components (NEW)

| Component | Personality Touch |
|-----------|-------------------|
| `Button` | Press: scale(0.98) + shadow shrink; Loading: friendly spinner |
| `Input` | Focus: warm border + subtle glow; Error: gentle shake |
| `Card` | Hover: slight lift (2px) + warm shadow; Not sterile |
| `Badge` | Pill shape, friendly colors, subtle pulse on new |
| `Modal` | Enter: scale(0.95)→1 + fade; Exit: reverse; Backdrop: warm overlay |
| `EmptyState` | Hand-drawn illustration, encouraging copy, clear action |
| `Toast` | Slide from bottom, auto-dismiss 4s, swipe to dismiss |

---

## 3. Component Inventory

### 3.1 Existing (Stable — Theme v2.1)

Semua komponen di bawah ada di `packages/ui/src/components/` dan diekspor dari
`packages/ui/src/index.ts`. Storybook kolom `✓` berarti ada `*.stories.tsx`
(katalog hidup: `pnpm storybook:ui`).

| Component | File | Storybook | Status |
|-----------|------|-----------|--------|
| `Alert` | `Alert.tsx` | — | Stable |
| `Avatar` | `Avatar.tsx` | — | Stable |
| `Badge` | `Badge.tsx` | ✓ | Stable |
| `Button` | `Button.tsx` | ✓ | Stable |
| `Card` | `Card.tsx` | ✓ | Stable |
| `CartSidebar` | `CartSidebar.tsx` | — | Stable |
| `CategoryTabs` | `CategoryTabs.tsx` | ✓ | Baru (v2.1) |
| `Chart` | `Chart.tsx` | — | Stable |
| `ColorPicker` | `ColorPicker.tsx` | ✓ | Baru (v2.1) |
| `CurrencyInput` | `CurrencyInput.tsx` | ✓ | Baru (v2.1) |
| `CustomerSearchSelect` | `CustomerSearchSelect.tsx` | ✓ | Baru (v2.1) |
| `DataTable` | `DataTable.tsx` | — | Stable |
| `DateRangePicker` | `DateRangePicker.tsx` | ✓ | Baru (v2.1) |
| `EmptyState` | `EmptyState.tsx` | — | Stable |
| `FeePreviewCalculator` | `FeePreviewCalculator.tsx` | ✓ | Baru (v2.1) |
| `FileUpload` | `FileUpload.tsx` | ✓ | Baru (v2.1) |
| `Input` | `Input.tsx` | ✓ | Stable |
| `Interactive` | `Interactive.tsx` | — | Stable |
| `MenuCard` | `MenuCard.tsx` | — | Stable |
| `Modal` | `Modal.tsx` | ✓ | Stable |
| `OrderItemRepeater` | `OrderItemRepeater.tsx` | ✓ | Baru (v2.1) |
| `OrderPreview` | `OrderPreview.tsx` | ✓ | Baru (v2.1) |
| `OverrideTable` | `OverrideTable.tsx` | ✓ | Baru (v2.1) |
| `PageHeader` | `PageHeader.tsx` | — | Stable |
| `PasswordInput` | `PasswordInput.tsx` | ✓ | Baru (v2.1) |
| `PeriodSelector` | `PeriodSelector.tsx` | ✓ | Baru (v2.1) |
| `PrinterTest` | `PrinterTest.tsx` | ✓ | Baru (v2.1) |
| `PrintReceipt` | `PrintReceipt.tsx` | ✓ | Baru (v2.1) |
| `Progress` | `Progress.tsx` | — | Stable |
| `QtyControl` | `QtyControl.tsx` | ✓ | Baru (v2.1) |
| `QuickAction` | `QuickAction.tsx` | — | Stable |
| `RuleTypeSelector` | `RuleTypeSelector.tsx` | ✓ | Baru (v2.1) |
| `Select` | `Select.tsx` | ✓ | Stable |
| `SettingsLayout` | `SettingsLayout.tsx` | ✓ | Baru (v2.1) |
| `Skeleton` | `Skeleton.tsx` | — | Stable |
| `StatCard` | `StatCard.tsx` | — | Stable |
| `StatusTransitionSelect` | `StatusTransitionSelect.tsx` | ✓ | Baru (v2.1) |
| `Table` | `Table.tsx` | ✓ | Stable |
| `Tabs` | `Tabs.tsx` | — | Stable |
| `TagsInput` | `TagsInput.tsx` | ✓ | Baru (v2.1) |
| `TenantSwitcher` | `TenantSwitcher.tsx` | — | Stable |
| `Textarea` | `Textarea.tsx` | — | Stable |
| `ThemeProvider` | `ThemeProvider.tsx` | ✓ | Stable |
| `TierEditor` | `TierEditor.tsx` | ✓ | Baru (v2.1) |

Backlog Storybook: 16 komponen lama belum punya `*.stories.tsx` (lihat kolom
`—`); semuanya sudah terimplementasi dan diekspor.

### 3.2 PRD Components — Completed in v2.1

Semua komponen prioritas High dan Medium dari PRD sudah diimplementasikan
sebagai bagian dari rilis token v2.1 dan tercantum di tabel 3.1:

- **High (13):** `CurrencyInput`, `TagsInput`, `DateRangePicker`, `PeriodSelector`, `RuleTypeSelector`, `TierEditor`, `FeePreviewCalculator`, `CategoryTabs`, `QtyControl`, `OrderPreview`, `CustomerSearchSelect`, `StatusTransitionSelect`, `PrintReceipt`.
- **Medium (7):** `OverrideTable`, `OrderItemRepeater`, `SettingsLayout`, `ColorPicker`, `FileUpload`, `PasswordInput`, `PrinterTest`.
- **Critical (3):** `DataTable`, `CartSidebar`, `MenuCard` (sudah tersedia sebelumnya).

Tidak ada komponen PRD yang tersisa di backlog. Kontrak API tiap komponen
dapat dibaca langsung dari file + story masing-masing.

---

## 4. Layout Patterns

### 4.1 Dashboard Layout (Casual & Spacious)

```
<ThemeProvider>
  <SuperAdminLayout>          {/* Sidebar + Header + Main */}
    <PageHeader>              {/* Title + friendly description + actions */}
      <DataTable />           {/* or Card Grid — generous gaps */}
      <Modal />               {/* Create/Edit — centered, rounded-2xl */}
      <EmptyState />          {/* Hand-drawn illustration + encouragement */}
    </PageHeader>
  </SuperAdminLayout>
</ThemeProvider>
```

**Sidebar**: Fixed `w-64` desktop, **collapsible to `w-16` icons only**, drawer mobile. **Warm background**.

**Header**: Sticky top, `h-16`, **warm border**, page title + user avatar (friendly).

**Main**: `p-6 lg:p-8`, max-width `7xl` (1280px) centered. **Gap 6-8 between sections**.

### 4.2 POS Layout (Speed & Clarity)

```
<ThemeProvider>
  <TenantProvider>
    <POSLayout>               {/* CategoryTabs + MenuGrid + CartSidebar */}
      <RestaurantSelector />  {/* Friendly dropdown, persists */}
      <CategoryTabs />        {/* Horizontal scroll, snap, icons + labels */}
      <MenuGrid>              {/* 2-col desktop, 1-col mobile, gap-4 */}
        <MenuCard />          {/* Large, pressable, image, price bold */}
      </MenuGrid>
      <CartSidebar>           {/* Desktop: sticky right w-80; Mobile: bottom sheet */}
        <CustomerForm />      {/* Large inputs, autocomplete */}
        <OrderPreview />      {/* Warm fee highlight, per-resto cards */}
        <QtyControl />        {/* Big buttons, haptic */}
        <Actions />           {/* Primary: "Bayar & Cetak" — accent orange */}
      </CartSidebar>
    </POSLayout>
  </TenantProvider>
</ThemeProvider>
```

**CartSidebar Mobile**: Bottom sheet, **drag handle**, swipe down to dismiss, **safe-area inset**.

### 4.3 Page Header Pattern (Friendly)

```tsx
<PageHeader>
  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
    <div>
      <h1 className="text-2xl font-semibold text-slate-900">Kelola Menu</h1>
      <p className="text-slate-500 mt-1">Atur makanan, minuman, dan kategori toko Anda</p>
    </div>
    <div className="flex items-center gap-2 flex-wrap">
      <Button variant="outline" size="lg">Impor CSV</Button>
      <Button size="lg" className="bg-primary hover:bg-primary/90">
        <Plus className="h-4 w-4 mr-2" /> Tambah Menu
      </Button>
    </div>
  </div>
</PageHeader>
```

---

## 5. Form Patterns (Friendly & Forgiving)

### 5.1 Form Library

- **React Hook Form** + **Zod** for validation
- All forms: `useForm({ resolver: zodResolver(schema), mode: 'onChange' })` — **instant feedback**
- Submit: `handleSubmit(onSubmit)` with loading state

### 5.2 Field Components (Generous & Warm)

| Field | Component | Friendly Touches |
|-------|-----------|------------------|
| Text | `Input` | **h-12**, warm focus, clear button optional |
| Email | `Input type="email"` | Auto-complete, friendly error |
| Password | `PasswordInput` | **Show/hide toggle**, strength meter (🌱→🌿→🌳) |
| Number | `CurrencyInput` / `Input type="number"` | **Stepper buttons**, prefix "Rp" |
| Select | `Select` | **h-12**, searchable if >8 options, friendly placeholder |
| Multi-select | `TagsInput` | **Pill tags**, removable, enter to add |
| Date | `DateRangePicker` | **Preset pills**, calendar friendly |
| Boolean | `Switch` / `Checkbox` | **Animated**, labels friendly |
| File | `FileUpload` | **Drag-drop zone**, preview, progress ring |

### 5.3 Form Layout (Breathing Room)

```tsx
<form className="space-y-8">  {/* was space-y-6 */}
  <Section title="Informasi Dasar" description="Isi data utama menu ini">
    <div className="grid gap-6 md:grid-cols-2">  {/* gap-6 was gap-4 */}
      <Input label="Nama Menu" placeholder="Contoh: Nasi Goreng Spesial" {...register('name')} />
      <Select label="Kategori" options={categories} placeholder="Pilih kategori" {...register('category')} />
    </div>
  </Section>
  <div className="flex justify-end gap-3 pt-6 border-t border-cream-200">
    <Button type="button" variant="ghost" size="lg">Batal</Button>
    <Button type="submit" size="lg" loading={isSubmitting}>Simpan Perubahan</Button>
  </div>
</form>
```

---

## 6. Data Display Patterns

### 6.1 Tables (DataTable) — Friendly & Scannable

| Feature | Friendly Implementation |
|---------|------------------------|
| Server-side | TanStack Table (headless) + server pagination |
| Row hover | **Lift 2px + warm shadow** — not just bg change |
| Row actions | **Dropdown menu** with icons + labels, not icon-only |
| Selection | **Checkbox with label**, bulk actions toolbar (friendly) |
| Empty | `EmptyState` with **hand-drawn illustration** + "Mulai tambah data" |
| Loading | `Skeleton` rows with **warm pulse animation** |
| Responsive | `< md`: **Card view** — each row a card, stacked fields |
| Density | **Comfortable default** (48px row), compact option |

### 6.2 Stats Cards (KPI) — Warm & Clear

```tsx
<StatCard
  title="Pesanan Hari Ini"
  value={127}
  change="+12%"
  changeType="positive"
  icon={<ShoppingCart className="h-6 w-6 text-primary" />}
  accentColor="primary"  // top border accent
/>
```

### 6.3 Status Badges — Semantic & Friendly

| Status | Variant | Label (Indonesian) | Icon |
|--------|---------|-------------------|------|
| Active/Paid/Delivered | `success` | **Lunas / Selesai / Aktif** | ✓ Circle |
| Pending/Processing | `warning` | **Menunggu / Diproses** | Clock |
| Cancelled/Failed | `destructive` | **Dibatalkan / Gagal** | X Circle |
| Draft/Unpaid | `outline` | **Draft / Belum Bayar** | File |
| Info | `info` | **Info** | Info Circle |

**Badge variant `friendly`**: `bg-cream-100 text-slate-700 border-cream-200` for neutral tags.

---

## 7. Anti-Patterns (Dilarang — Strict)

| ❌ Anti-Pattern | ✅ Friendly Alternative |
|-----------------|------------------------|
| Cold corporate blue (#2563eb) everywhere | **Warm teal primary**, cream backgrounds |
| Gray-50/100/200 sterile backgrounds | **Cream-50/100/200** — warm neutrals |
| Sharp 4-6px radius on everything | **10-28px radius** — approachable geometry |
| Harsh black shadows (0.1-0.25 opacity) | **Soft slate shadows** (0.06-0.1 opacity, layered) |
| 14px body text, 1.5 line-height | **15-16px body, 1.6 line-height** — readable |
| Uppercase labels with tracking-wide | **Sentence case, medium weight** — human |
| Em dash (—) in headlines | **Comma, period, or line break** |
| Generic CTA: "Submit", "Save", "Get Started" | **Specific: "Simpan Menu", "Buat Pesanan", "Mulai Jualan"** |
| Icon-only buttons without tooltip | **Icon + label** or `aria-label` + tooltip |
| Dense tables (36px row, no hover) | **Comfortable rows (48px), hover lift, card view mobile** |
| Modal enters with fade+scale(0.95) linear | **Spring enter: scale(0.95)→1.02→1, fade** |
| Toast: top-right, auto-dismiss 3s | **Bottom-center, slide up, 4s, swipe dismiss, action button** |
| Loading: spinner only | **Skeleton matching content shape, warm pulse** |
| Empty state: "No data found" + generic icon | **Hand-drawn illustration + "Belum ada menu — yuk tambah pertama!" + CTA** |
| Error: red border + "Invalid input" | **Warm error color + "Oops, nama menu belum diisi" + focus field** |
| Confirmation: "Are you sure?" | **"Hapus menu ini? Pelanggan tidak bisa memesan lagi." + "Hapus" (destructive) / "Batal"** |

---

## 8. Responsive Rules (Touch-First)

| Breakpoint | Behavior |
|------------|----------|
| `< sm` (640px) | **Single column**, full-width buttons (min 48px h), stacked forms, **bottom sheets** |
| `< md` (768px) | Table → **card view**, sidebar → **drawer**, cart → **bottom sheet**, 2-col → 1-col |
| `< lg` (1024px) | Sidebar **collapsible**, 3-col → 2-col grids, comfortable density |
| `≥ lg` | Full layout, 3-col grids, sticky sidebars, hover states active |

**Rule R-11**: Test every page at **375px, 768px, 1024px, 1440px**. Touch targets **min 48x48px** everywhere.

---

## 9. Print Styles (Receipt/Invoice — Friendly Thermal)

```css
@media print {
  @page {
    size: 58mm auto;  /* or 80mm */
    margin: 0;
  }
  .no-print { display: none !important; }
  .print-only { display: block !important; }
  body { background: white; font-family: 'JetBrains Mono', monospace; }
  .receipt { width: 100%; max-width: 58mm; margin: 0; padding: 8px; font-size: 11px; line-height: 1.4; }
  .receipt .logo { text-align: center; margin-bottom: 8px; }
  .receipt .shop-name { font-size: 14px; font-weight: 600; }
  .receipt .tagline { font-size: 10px; opacity: 0.7; }  /* friendly tagline */
  .receipt hr { border: none; border-top: 1px dashed #000; margin: 6px 0; }
  .receipt .item { display: flex; justify-content: space-between; margin: 4px 0; }
  .receipt .item-name { flex: 1; }
  .receipt .item-qty-price { text-align: right; white-space: nowrap; margin-left: 8px; }
  .receipt .total { font-weight: 700; font-size: 13px; border-top: 1px dashed #000; padding-top: 6px; }
  .receipt .thank-you { text-align: center; margin-top: 12px; font-size: 11px; opacity: 0.8; }
  .receipt .qr-code { text-align: center; margin: 8px 0; }
}
```

**Rule R-12**: Receipt has **shop name + friendly tagline**, clear items, **thank you note**, optional QR for digital receipt.

---

## 10. Dark Mode

- Controlled by `ThemeProvider` (light/dark/system)
- **Default: Light (cream)** — shopping apps are primarily light
- Tokens support both via CSS variables
- **Rule R-13**: All components must work in both modes. Test contrast. Dark mode uses **warm dark** (slate-900/950, not pure black).

---

## 11. Icon Rules

- **Library**: `lucide-react` only
- **Size**: `h-4 w-4` (inline), `h-5 w-5` (button), `h-6 w-6` (header), `h-8 w-8` (empty state)
- **Style**: **Stroke 2, round caps, round joins** — friendly, not sharp
- **Usage**: Functional only (action, navigation, status indicator)
- **Forbidden**: Decorative sparkles, magic wands, robot heads, generic AI orbs, filled icons (use outline)

---

## 12. Loading & Empty States (Delightful)

| State | Component | Friendly Touch |
|-------|-----------|----------------|
| Page loading | Full-screen **warm pulse spinner** (centered) | "Memuat toko Anda..." |
| List/Table loading | `Skeleton` rows (3-5) with **warm cream pulse** | Matches content shape |
| Card loading | `Skeleton` card shape, rounded-xl | Subtle shimmer |
| No data | `EmptyState` with **hand-drawn illustration** | Encouraging copy + primary CTA |
| Error | `Alert` (destructive) + **retry action** | "Coba lagi" button, not just "OK" |
| Success | `Toast` (success) + **checkmark animation** | Auto-dismiss 4s, swipe away |

---

## 13. Error Handling (Friendly & Actionable)

| Level | Component | Friendly Copy Example |
|-------|-----------|----------------------|
| Field | `Input.error` | "Nama menu belum diisi — pelanggan butuh tahu ini apa" |
| Form | `Alert` at top | "Beberapa kolom butuh perhatian. Kami highlight di bawah ya." |
| Page | `Alert` + `EmptyState` | "Gagal memuat data. Coba refresh atau hubungi kami." |
| Toast | `Toast` (Sonner) | "Berhasil menyimpan! 🎉" / "Gagal: server sibuk, coba sebentar lagi" |
| Network | `Toast` + **offline banner** | "Koneksi terputus. Perubahan tersimpan lokal, akan sync nanti." |

---

## 14. File Structure

```
packages/ui/
├── design-system/
│   └── tokens.ts          # Design tokens v2.1 (source of truth, AA action pairs)
├── components/
│   ├── ui/                # shadcn-style primitives (Radix wrappers)
│   ├── *.tsx              # 44 components — daftar lengkap + status di Section 3.1
│   ├── *.stories.tsx      # 28 cerita Storybook (semua komponen baru v2.1 punya)
│   └── ...
├── utils/
│   └── cn.ts              # cn(), formatters (Indonesian locale)
├── .storybook/            # Config Storybook UI (port 6006)
├── UI_RULES.md            # This file
└── index.ts               # Barrel export semua komponen

design/                      # (repo root) mockup visual SVG + README
├── README.md
└── mockups/*.svg            # POS, dashboard overview, daftar toko, login
```

---

## 15. Adding New Components (Theme-Aware)

1. **Create** `components/NewComponent.tsx` following pattern (Section 2.1)
2. **Use updated tokens** from `design-system/tokens.ts` (warm, generous, AA pairs)
3. **Add personality**: spring transitions, press feedback, friendly copy
4. **Accessibility**: focus-visible (warm ring), ARIA, semantic HTML, 48px touch targets
5. **Responsive**: Mobile-first, card view `< md`, bottom sheets mobile
6. **Export** in `index.ts`
7. **Document** in this file (Section 3.1 — file, story status, status)
8. **Add a story** `NewComponent.stories.tsx` (CSF3, realistic Indonesian data)
9. **Test**: 3 breakpoints + dark mode + touch device; run `pnpm harness --only=design`

---

## 16. Versioning & Changes

| Change Type | Process |
|-------------|---------|
| Token change | Update `tokens.ts` → audit all components → bump version |
| New component | Build → document here → export → PR review |
| Breaking change | Major version, migration guide, deprecation notice |
| Bug fix | Patch version, test existing usage |
| Theme tweak | Minor version, visual regression check |

---

## 17. Checklist for PR Review (Theme-Aware)

- [ ] Uses **updated design tokens** (warm, generous, no hardcoded values)
- [ ] Follows component pattern (CVA, forwardRef, asChild)
- [ ] **Accessibility**: focus-visible (warm ring), ARIA, semantic HTML, 48px touch targets
- [ ] **Responsive**: tested at 375/768/1024/1440px, card view mobile, bottom sheets
- [ ] **Dark mode**: works without contrast issues (warm dark)
- [ ] **No anti-patterns** (Section 7) — especially cold/sterile patterns
- [ ] **Personality**: spring transitions, press feedback, friendly copy
- [ ] Loading/empty/error states **delightful** (Section 12)
- [ ] Print styles if applicable (Section 9)
- [ ] Exported in `index.ts`
- [ ] Documented in this file

---

## 18. References

- `DESIGN.md` (root) — Brand identity, palette, app-screen rules
- `design/README.md` + `design/mockups/*.svg` — Visual mockups for POS, dashboard, tenants, login
- `antislop` skills — Anti-slop filters (UI, copy, human, layout, code)
- `design-taste-frontend` — Art direction for pages
- `tokens.ts` — Design tokens (this package, v2.1, accessible action pairings)
- `tailwind.config.ts` — Token mapping to Tailwind
- `Storybook` — Live component catalog (`pnpm storybook:ui`, port 6006)

---

*End of UI Rules v2.1 — Shopping Friendly & Casual*