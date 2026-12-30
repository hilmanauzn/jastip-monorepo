# DESIGN.md — Jastip Design System

**Theme**: Shopping Friendly, Casual, Easy to Use, Not Stiff  
**Version**: 2.1  
**Last Updated**: 2026-12-30

This design system evolved from the invoice-generator palette (Titipmarinceu) to a warm retail-native style. The style fits POS and small-shop dashboards. It is not stiff enterprise software.

---

## 1. Core Principles

| Principle | Expression |
|-----------|------------|
| One primary color plus one accent | Primary action: Warm Teal-700 (#0f766e). Accent: Sunny Orange — accent surfaces/illustration #f97316, accent text/buttons with white text #c2410c; only for cart, jastip fee, and order total. |
| Colors from brand identity | Warm cream background, soft slate text, teal primary — not cold corporate blue or gray. |
| No glassmorphism, blur, or gradient by default | Solid backgrounds plus 1px warm borders. Gradient only with brand justification. |
| Generous and friendly radius | Base 10px, cards 20px, modals 28px — not stiff 4-8px. |
| No emoji in UI text | Emoji only in empty state or illustration. Icons: Lucide outline, stroke 2, round caps. |
| Navigation only to real pages | 404 pages are hidden or marked "Coming soon". |
| Honest numbers and empty states | No fake stats. Empty state equals hand-drawn illustration plus action CTA. |
| Touch-first, accessible | Minimum 48px touch targets. Focus-visible warm ring. WCAG AA contrast. White-text action steps: primary-700 `#0f766e` (5.47:1), accent-700 `#c2410c` (5.18:1), success-700 `#15803d` (5.02:1), warning-700 `#b45309` (5.02:1), error-600 `#dc2626` (4.83:1). Muted text uses slate-500 `#64748b` (4.64:1 on cream-50). |

---

## 2. Color Palette (New — Warm and Friendly)

| Token | HSL | Hex | Usage |
|-------|-----|-----|-------|
| `--background` | `45 100% 98%` | `#fefcf7` | Page background — warm cream |
| `--foreground` | `222 47% 11%` | `#0f172a` | Primary text — soft slate |
| `--card` | `0 0% 100%` | `#ffffff` | Card, modal, dropdown surface |
| `--card-foreground` | `222 47% 11%` | `#0f172a` | Text on card |
| `--primary` | `175 77% 26%` | `#0f766e` | Primary action — warm teal (AA with white, 5.47:1) |
| `--primary-foreground` | `0 0% 100%` | `#ffffff` | Text on primary |
| `--primary-hover` | `176 69% 22%` | `#115e59` | Hover primary |
| `--secondary` | `40 60% 97%` | `#fdf8f0` | Secondary background, subtle cards |
| `--secondary-foreground` | `222 47% 11%` | `#0f172a` | Text on secondary |
| `--muted` | `40 60% 97%` | `#fdf8f0` | Muted background |
| `--muted-foreground` | `215 16% 47%` | `#64748b` | Helper text, placeholder (AA on cream, 4.64:1) |
| `--accent` | `30 100% 92%` | `#ffedd5` | Accent background — sunny orange light |
| `--accent-foreground` | `222 47% 11%` | `#0f172a` | Text on accent |
| `--accent-hover` | `25 95% 48%` | `#f97316` | Accent surface/highlight — pair with dark accent-foreground (never white text) |
| `--destructive` | `0 72% 51%` | `#dc2626` | Delete, dangerous (AA with white, 4.83:1) |
| `--destructive-foreground` | `0 0% 100%` | `#ffffff` | Text on destructive |
| `--border` | `38 50% 92%` | `#f5ebe0` | Dividers, input borders — warm |
| `--input` | `38 50% 92%` | `#f5ebe0` | Input border |
| `--ring` | `174 83% 31%` | `#0d9488` | Focus ring — warm teal |
| `--success` | `142 72% 29%` | `#15803d` | Paid, delivered, active (success-700, AA with white) |
| `--success-foreground` | `0 0% 100%` | `#ffffff` | Text on success |
| `--success-bg` | `142 69% 89%` | `#dcfce7` | Success background |
| `--warning` | `26 90% 37%` | `#b45309` | Pending, processing (warning-700, AA with white) |
| `--warning-foreground` | `0 0% 100%` | `#ffffff` | Text on warning |
| `--warning-bg` | `48 96% 89%` | `#fef3c7` | Warning background |
| `--info` | `221 83% 53%` | `#2563eb` | Neutral info |
| `--info-foreground` | `0 0% 100%` | `#ffffff` | Text on info |
| `--info-bg` | `221 83% 91%` | `#dbeafe` | Info background |

---

## 3. Radius (Generous and Friendly)

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-sm` | `0.375rem` (6px) | Badges, pills, checkboxes |
| `--radius-md` | `0.625rem` (10px) | Inputs, selects, buttons — base |
| `--radius-lg` | `0.875rem` (14px) | Cards, tables, dropdowns |
| `--radius-xl` | `1.25rem` (20px) | Modals, main panels |
| `--radius-2xl` | `1.75rem` (28px) | Hero modals, major sheets |
| `--radius-full` | `9999px` | Avatars, status pills, FAB |

Rule: Rounder equals friendlier. Default card uses `rounded-xl` (20px). Button uses `rounded-md` (10px).

---

## 4. Spacing (Generous Base = 6px)

```
0, 1(6px), 2(12px), 3(18px), 4(24px), 5(30px), 6(36px), 8(48px), 10(60px), 12(72px), 16(96px), 20(120px), 24(144px)
```

Base is 6px (was 4px). More breathing room equals less cognitive load.

---

## 5. Shadows (Soft, Warm, Layered)

| Token | Value | Usage |
|-------|-------|-------|
| `shadow-warm-sm` | `0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.06)` | Cards default, input focus |
| `shadow-warm-md` | `0 4px 12px -2px rgb(15 23 42 / 0.08), 0 2px 6px -2px rgb(15 23 42 / 0.06)` | Modals, dropdowns, popovers |
| `shadow-warm-lg` | `0 12px 24px -4px rgb(15 23 42 / 0.10), 0 4px 12px -4px rgb(15 23 42 / 0.06)` | Major overlays, mobile sheets |
| `shadow-none` | `none` | Most elements |

Rule: Shadows are warm (slate-based), soft (low opacity), layered (two layers). No harsh drop shadows.

---

## 6. Transitions and Motion (Springy and Natural)

| Token | Value | Usage |
|-------|-------|-------|
| `transition-fast` | `150ms cubic-bezier(0.34, 1.56, 0.64, 1)` | Hover, focus |
| `transition-normal` | `200ms cubic-bezier(0.34, 1.56, 0.64, 1)` | Open, close, dropdown, modal |
| `transition-slow` | `300ms cubic-bezier(0.34, 1.56, 0.64, 1)` | Complex, sheets |

Easing: `cubic-bezier(0.34, 1.56, 0.64, 1)` equals gentle spring. No linear, no harsh ease-in-out.
No infinite animations (pulse, bounce, float, marquee). Only feedback: press, hover, focus, open, close.
Reduced motion: `prefers-reduced-motion` sets duration to 0.01ms and disables animations.

---

## 7. Typography (Relaxed and Readable)

| Property | Value |
|----------|-------|
| Font Sans | `IBM Plex Sans, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif` |
| Font Mono | `JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` |
| Line Height | tight: 1.3, normal: 1.6, relaxed: 1.8 |
| Weights | normal: 400, medium: 500, semibold: 600, bold: 700 |
| Base Size | 16px (was 14px) — readable |
| Tabular Nums | All currency, IDs, numbers use `font-mono tabular-nums` |

Rules:
- Headings: `font-semibold tracking-tight`, sentence case.
- Labels: `font-medium`, sentence case. No uppercase with wide tracking.
- Body: 16px, line-height 1.6 — relaxed reading.
- No em dash (—) in headlines. Use comma or period.

---

## 8. Accent and Decoration Rules

| Rule | Description |
|------|-------------|
| Accent Orange | Only on cart, order total, or jastip fee — one key moment. Not on badge, icon, or border. |
| Primary Teal | Maximum one per screen — main CTA. Secondary uses `variant="secondary"` or `ghost`. |
| No Gradient Default | Gradient only with brand justification (hero, special campaign). |
| No Glassmorphism or Blur | Solid background plus 1px warm border. Backdrop blur only for modal overlay. |
| Status Colors | Semantic only: success=green, warning=amber, error=red, info=blue. |

---

## 9. Navigation and Controls

- Every navbar item has a real destination. 404 goes to hidden or "Coming soon".
- Every interactive element has real behavior (no decorative buttons).
- Touch targets: Minimum 48x48px (WCAG), comfortable 56x56px, spacious 64x64px.
- Focus visible: Warm teal ring 2px, offset 2px, white — required on all interactive elements.

---

## 10. Visual Mockups

Visual design artifacts live in [`design/`](design/README.md) as static SVG
(no Figma dependency). Each file is versioned with the code and checked by
`pnpm harness --only=design`.

| Screen | Mockup | App route |
|---|---|---|
| POS — Pesanan Baru | [`design/mockups/pos-new-order.svg`](design/mockups/pos-new-order.svg) | `apps/pos` `/` |
| Dashboard — Ringkasan Toko | [`design/mockups/dashboard-overview.svg`](design/mockups/dashboard-overview.svg) | `apps/dashboard` `/dashboard` |
| Dashboard — Daftar Toko | [`design/mockups/dashboard-tenants.svg`](design/mockups/dashboard-tenants.svg) | `apps/dashboard` `/tenants` |
| Halaman Masuk | [`design/mockups/login.svg`](design/mockups/login.svg) | `/login` (dashboard & POS) |

- Palette, radius, shadow, and typography in mockups follow this file and
  `packages/ui/src/design-system/tokens.ts` v2.1.
- Accessible action pairings: primary-700 `#0f766e`, accent-700 `#c2410c`,
  success-700 `#15803d`, warning-700 `#b45309`, error-600 `#dc2626` with white
  text; muted text slate-500 `#64748b` on cream surfaces.