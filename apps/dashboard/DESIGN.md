# DESIGN.md — Jastip Dashboard

**Theme**: **Shopping Friendly • Casual • Easy to Use • Not Stiff**  
**App**: Dashboard (admin.jastip.com)  
**Audience**: Super Admin, Tenant Admin — internal operations  
**Version**: 2.1 (App-specific from root DESIGN.md v2.1)  
**Last Updated**: 2026-12-30

---

## 1. Dashboard-Specific Principles

| Prinsip | Ekspresi Dashboard |
|---------|-------------------|
| **Data-dense but breathable** | Admin melihat banyak data — gunakan generous spacing, card-based layout, hover lift untuk scan cepat. |
| **Single primary action per screen** | Satu tombol teal utama (Create Tenant, Add Menu, dll). Sekunder: ghost/outline. |
| **Real-time feel without fake data** | Skeleton loading yang mirip konten asli. Empty state = ilustrasi + CTA nyata. |
| **Tenant-aware** | Header menunjukkan tenant aktif. Tenant switcher di top-bar (Super Admin). |
| **Keyboard-first navigation** | Semua action accessible via keyboard. Focus ring warm teal wajib. |

---

## 2. Layout & Shell

### Top Bar (h-16 / 64px)
- Background: `--card` (white), border-bottom: `--border` (warm cream)
- Left: Logo + tenant name (clickable untuk switch tenant)
- Right: User avatar, notifications, settings
- Sticky top-0, z-10

### Sidebar (w-64 / 256px desktop, drawer mobile)
- Background: `--card` (white), border-right: `--border`
- Sections: Navigation, Quick Actions, User Profile
- Collapsible ke icon-only (w-16) via toggle
- Mobile: slide-over drawer dengan backdrop

### Content Area
- Max-width: `max-w-7xl` (1280px)
- Padding: `p-4 sm:p-6 lg:p-8` (mobile 16px → desktop 32px)
- Background: `--background` (warm cream `#fefcf7`)

---

## 3. Dashboard-Specific Components

### StatCard (KPI Card)
```
┌─────────────────────────────────┐
│ Total Pesanan          📦  1,234│  ← Label + Icon (teal bg)
│                         +12% ▲  │  ← Value + trend (green/red)
│                     vs bulan lalu│
└─────────────────────────────────┘
- Radius: `--radius-xl` (20px)
- Hover: lift 2px + `shadow-warm-md`
- Value: 28px, font-mono, tabular-nums, font-semibold
- Label: 14px, slate-500, sentence case
- Trend: 13px, semibold, semantic color
```

### DataTable (Admin Tables)
- Row height: **56px** (comfortable), compact **48px**
- No zebra striping
- Header: 14px, regular, slate-500, sentence case, border-bottom 1px
- Hover: lift 2px + `shadow-warm-sm` (NOT just bg change)
- Numbers: right-aligned, `font-mono tabular-nums`
- Status: pill badge (radius-full, tint + dark text)
- Actions: ghost button "Detail" / "Edit" / "Hapus"

### EmptyState (Dashboard)
```
┌─────────────────────────────────┐
│        📦 (hand-drawn)          │
│    Belum ada tenant             │
│  Mulai dengan menambahkan       │
│  tenant pertama Anda            │
│                                 │
│    [Tambah Tenan Pertama]       │  ← Primary CTA
│    [Impor CSV]                  │  ← Secondary CTA
└─────────────────────────────────┘
- Illustration: hand-drawn style SVG
- Copy: encouraging, specific to context
- CTA: Primary + Secondary (max 2)
```

### TenantSwitcher (Super Admin)
- Dropdown di top-bar (kanan logo)
- List tenant: nama, slug, status badge
- Searchable jika >10 tenant
- Loading skeleton saat fetch

---

## 4. Page Templates

### Overview / Dashboard Home
```
┌─────────────────────────────────────────────────────┐
│ Dashboard                    [Tenant ▼] [User ▼]    │  ← Top Bar
├──────────────┬──────────────────────────────────────┤
│              │  Total Pesanan  Pendapatan  ...     │  ← StatCard Grid (4 cols)
│   Sidebar    ├──────────────────────────────────────┤
│              │  Pesanan Terbaru                      │  ← DataTable
│              │  ┌────┬──────┬──────┬────┬────┬────┐ │
│              │  │#   │Customer│Rest.│Total│Stat│Pay│ │
│              │  ├────┼──────┼──────┼────┼────┼────┤ │
│              │  │ORD │Budi  │Warung│45K │Ready│Paid│ │
│              │  └────┴──────┴──────┴────┴────┴────┘ │
│              ├──────────────────────────────────────┤
│              │  Quick Actions                        │  ← Card Grid (3 cols)
│              │  ┌────────┐ ┌────────┐ ┌────────┐    │
│              │  │+ Tenant│ │ Menu   │ │Analytics│    │
│              │  └────────┘ └────────┘ └────────┘    │
└──────────────┴──────────────────────────────────────┘
```

### List Pages (Tenants, Menu, Orders, Customers)
- Page Title: H1 24px semibold, sentence case (e.g., "Tenants", "Menu Management")
- Subtitle: 16px slate-500, 1 sentence context
- Toolbar: Search + Filter + Primary CTA (right-aligned)
- Content: DataTable with pagination
- Mobile: Card list view (stack)

### Detail/Edit Pages
- Two-column: Form (2/3) + Sidebar info (1/3)
- Form: Card sections, grouped fields
- Validation: inline error (warm red), focus field on submit error
- Actions: Cancel (ghost) + Save (primary) - bottom right

---

## 5. Color Usage (Dashboard)

| Context | Color |
|---------|-------|
| Primary CTA | `--primary` (warm teal) — **max 1 per screen** |
| Secondary actions | `--secondary` bg + border (cream) |
| Destructive | `--destructive` (red) — only delete/dangerous |
| Success status | `--success` (green) — paid, delivered, active |
| Warning status | `--warning` (amber) — pending, processing |
| Info status | `--info` (blue) — neutral info |
| Jastip Fee / Money highlight | `--accent-hover` (sunny orange) — **only money totals** |

---

## 6. Responsive Behavior

| Breakpoint | Behavior |
|------------|----------|
| `< 640px` (mobile) | Sidebar → drawer. StatCard 1 col. Table → card list. Toolbar stacks. |
| `640-1024px` (tablet) | Sidebar collapsed (icons). StatCard 2 col. Table horizontal scroll. |
| `≥ 1024px` (desktop) | Full sidebar. StatCard 4 col. Full table. |

---

## 7. Accessibility (Non-negotiable)

- [ ] All interactive: 48×48px minimum touch target
- [ ] Focus visible: `--ring` (warm teal) 2px, offset 2px
- [ ] Semantic HTML: `<nav>`, `<main>`, `<aside>`, `<section>`, `<article>`
- [ ] ARIA labels: icon-only buttons, status announcements
- [ ] Color contrast: WCAG AA (4.5:1 text, 3:1 UI)
- [ ] Keyboard: Tab order logical, Escape closes modals/drawers
- [ ] Screen reader: Table headers scoped, status changes announced

---

## 8. Component Inventory (Dashboard-Specific)

| Component | Status | Location |
|-----------|--------|----------|
| `StatCard` | 🟡 To build | `apps/dashboard/src/components/StatCard.tsx` |
| `DataTable` | 🟡 To build | `apps/dashboard/src/components/DataTable.tsx` |
| `TenantSwitcher` | 🟡 To build | `apps/dashboard/src/components/TenantSwitcher.tsx` |
| `EmptyState` | 🟡 To build | `apps/dashboard/src/components/EmptyState.tsx` |
| `PageHeader` | 🟡 To build | `apps/dashboard/src/components/PageHeader.tsx` |
| `Sidebar` | 🟢 Exists | `apps/dashboard/src/components/Sidebar.tsx` |
| `TopBar` | 🟢 Exists | `apps/dashboard/src/components/TopBar.tsx` |

---

## 9. Storybook Stories (Dashboard)

Run: `pnpm run storybook:dashboard` (port 6007)

| Story | Description |
|-------|-------------|
| `Dashboard/Layout/SidebarLayout` | Full dashboard shell with sidebar, top bar, content |
| `Dashboard/Layout/EmptyState` | Empty state with illustration + CTA |
| `Dashboard/StatCard/Default` | KPI card with trend |
| `Dashboard/StatCard/Loading` | Skeleton loading |
| `Dashboard/DataTable/Default` | Full data table with sorting, pagination |
| `Dashboard/DataTable/MobileCardView` | Card view on mobile |
| `Dashboard/TenantSwitcher/Default` | Tenant dropdown in top bar |
| `Dashboard/PageHeader/Default` | Page title + subtitle + toolbar |
| `Dashboard/PageHeader/WithActions` | Page header with filter + primary CTA |

---

## 10. Quick Reference (Tailwind Classes)

```tsx
// Page background
<div className="min-h-screen bg-background">

// Card
<div className="rounded-xl border border-cream-200 bg-white shadow-warm-sm hover:shadow-warm-md transition-shadow">

// Primary button (max 1 per screen)
<Button className="rounded-md">Simpan</Button>

// StatCard
<Card className="rounded-xl p-6 hover:shadow-warm-md transition-shadow card-hover">
  <div className="flex items-start justify-between">
    <div>
      <p className="text-sm text-slate-500">Label</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-slate-900">1,234</p>
    </div>
    <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
      <Icon />
    </div>
  </div>
  <div className="mt-4 flex items-center gap-1">
    <span className="text-sm font-medium text-success">+12%</span>
    <span className="text-sm text-slate-500">vs bulan lalu</span>
  </div>
</Card>

// Table row hover
<TableRow className="card-hover">
  <TableCell>...</TableCell>
</TableRow>

// Status badge
<Badge variant="outline" className="bg-success/10 text-success">Paid</Badge>

// Focus ring (auto via globals.css)
<input className="focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2" />
```

---

## 11. Anti-Patterns (Dashboard Specific)

| ❌ Jangan | ✅ Friendly Alternative |
|-----------|------------------------|
| Dense admin tables (36px rows) | **56px comfortable rows**, hover lift |
| Cold blue headers | **Warm teal primary** (`primary-700` #0f766e for white-text actions), cream bg |
| Generic "Submit" buttons | **"Simpan Menu", "Buat Tenant", "Proses Pesanan"** |
| Fake stats on empty dashboard | **Honest empty state** + illustration + CTA |
| Z-index wars | **Consistent layers**: base(0), sticky(10), modal(50), toast(100) |
| Loading spinners everywhere | **Skeleton matching content shape** |
| All caps headers | **Sentence case**, medium weight |

---

*Last updated: 2026-12-30 | Based on root DESIGN.md v2.1 | For Dashboard (admin.jastip.com)*