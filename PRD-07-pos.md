# PRD-07: POS (Point of Sale)
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Dokumen ini dibuat untuk konsep lama multi-tenant POS resto dan tidak berlaku.
> Konsep produk sudah direset menjadi platform multi-tenant white-label jastip.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Domain**: POS — Customer-Facing Ordering  
**Status**: Backend Done, POS UI Core Done, Tenant Resolution Missing, Dashboard Integration Missing  
**Priority**: Critical (Revenue-generating, customer-facing)  
**Last Updated**: 2025-10-28

---

## 1. Overview

POS is the staff-facing ordering interface used at each tenant's physical location(s). It must be fast, work offline-capable, and resolve tenant from subdomain (for example, `toko-a.jastip.com` goes to Tenant A).

---

## 2. Current POS Implementation (`apps/pos/src/app/(pos)/page.tsx`)

### 2.1 Features Working

| Feature | Status | Details |
|---------|--------|---------|
| Login | Done | Shared with dashboard |
| Restaurant Selector | Done | Dropdown filters menu |
| Menu Grid | Done | Grouped by category, 2-3 columns |
| Add to Cart | Done | Quantity plus and minus, remove |
| Cart Sidebar | Done | Persistent, shows subtotal |
| Customer Info | Done | Name, phone, ongkir, destination, notes |
| Real-time Preview | Done | Calls `/api/orders/preview` on change |
| Submit Order | Done | Creates order, clears cart, toast |
| Logout | Done | Clears auth |

### 2.2 Current Code Structure

```
apps/pos/
src/
  app/
    (auth)/login/          # Login page
    (pos)/
      layout.tsx           # POS layout (sidebar and header)
      page.tsx             # Main POS page (all logic here)
  components/              # (empty — all inline)
  middleware.ts            # Auth guard
```

### 2.3 Data Flow

```
1. useMe() returns user (tenantSlug from JWT)
2. useRestaurants({ isActive: true }) returns restaurant list
3. useMenus({ isAvailable: true, limit: 100 }) returns all menus
4. Client-side filter: menus.filter(m => m.restaurantId === selectedRestaurant)
5. Group by category to render sections
6. Cart state calls usePreviewOrder.mutate() returns OrderPreview
7. Submit calls useCreateOrder.mutate() returns Order
```

---

## 3. Critical Gaps (Must Fix)

### 3.1 Tenant Resolution (Blocker for Multi-Tenancy)

**Current**: Hardcoded or uses `user.tenantSlug` from JWT  
**Required**: Subdomain-based resolution

```
toko-a.jastip.com    → Tenant A (slug: "toko-a")
toko-b.jastip.com    → Tenant B (slug: "toko-b")
admin.jastip.com     → Dashboard (separate app)
api.jastip.com       → Backend
```

**Implementation:**
```typescript
// apps/pos/middleware.ts or layout.tsx
function getTenantFromSubdomain(): string | null {
  const hostname = window.location.hostname;
  // toko-a.jastip.com returns "toko-a"
  // localhost:3000 returns check localStorage or query param
  const subdomain = hostname.split('.')[0];
  if (subdomain && subdomain !== 'www' && subdomain !== 'admin' && subdomain !== 'api') {
    return subdomain;
  }
  return localStorage.getItem('pos_tenant_slug');
}
```

Then: Pass tenant to API calls via header or query param.

### 3.2 Component Extraction (Maintainability)

**Current**: All logic in single `page.tsx` (400+ lines)  
**Required**: Extract components

```
apps/pos/src/components/
  RestaurantSelector.tsx
  MenuGrid.tsx
  CategoryTabs.tsx
  MenuCard.tsx
  CartSidebar.tsx
  CustomerForm.tsx
  OrderPreview.tsx
  OrderSummary.tsx
  POSHeader.tsx
```

### 3.3 Persistence and Offline

| Gap | Solution |
|-----|----------|
| Cart lost on refresh | Persist to `localStorage` (key: `pos_cart_{tenantSlug}`) |
| Restaurant selection lost | Persist to `localStorage` |
| Offline draft | Service Worker plus IndexedDB (v2) |
| Pending orders queue | Local queue plus sync when online (v2) |

### 3.4 UX Improvements

| Improvement | Priority |
|-------------|----------|
| Category tabs (horizontal scroll) | High |
| Menu search and filter | High |
| Keyboard shortcuts (number keys for quantity) | Medium |
| Quick-add common items | Medium |
| Receipt print layout | High |
| Customer lookup (phone to name) | Medium |
| Split bill or multiple payments | Low |

---

## 4. POS Page Structure (Target)

```
/pos                          → POSPage (main)
/pos/history                  → OrderHistoryPage (optional)
/pos/settings                 → POSSettingsPage (printer, etc)
```

### 4.1 POSPage Layout (Desktop)

```
Header: Logo | Restaurant Selector | User | Logout
Sidebar: Categories (Tabs)
Main: Menu Grid (2-3 cols)
Sidebar Right: Cart Sidebar (persistent)
```

### 4.2 POSPage Layout (Mobile)

```
Header: Logo | Hamburger | User | Logout
Drawer: Categories (Tabs) + Restaurant Selector
Main: Menu Grid (1-2 cols)
Bottom Sheet: Cart (swipe up)
Bottom Sheet: Customer Form (on submit)
```