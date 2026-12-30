# PRD-06: Analytics and Reporting
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Dokumen ini dibuat untuk konsep lama multi-tenant POS resto dan tidak berlaku.
> Konsep produk sudah direset menjadi platform multi-tenant white-label jastip.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Domain**: Analytics (Insights and Decision Support)  
**Status**: Backend Done, Dashboard UI 404 (`/dashboard/analytics`), Dashboard Overview Partial, POS N/A  
**Priority**: High (Business visibility)  
**Last Updated**: 2025-10-28

---

## 1. Overview

Analytics provides visibility into sales performance, popular items, category trends, and restaurant comparisons. Dashboard overview shows key metrics. Dedicated analytics page provides deep-dive charts and tables.

---

## 2. Backend API (`apps/backend/src/routes/analytics.ts`)

### 2.1 Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/analytics/sales` | Yes | All | Time-series revenue and orders |
| GET | `/api/analytics/top-items` | Yes | All | Best-selling menu items |
| GET | `/api/analytics/by-category` | Yes | All | Revenue and quantity by category |
| GET | `/api/analytics/revenue-by-restaurant` | Yes | SUPER_ADMIN | Cross-restaurant comparison |

### 2.2 Sales Analytics (`/sales`)

**Query Params:**
- `period`: `daily` or `weekly` or `monthly` (default: daily)
- `dateFrom`: ISO date (default: 30 days ago)
- `dateTo`: ISO date (default: now)
- `tenantId`: SUPER_ADMIN only

**Response:**

```typescript
interface SalesAnalytics {
  period: 'daily' | 'weekly' | 'monthly';
  data: SalesDataPoint[];
  summary: {
    totalOrders: number;
    totalRevenue: number;
    totalJastipFee: number;
    avgOrderValue: number;
  };
}

interface SalesDataPoint {
  date: string;           // YYYY-MM-DD or YYYY-WW or YYYY-MM
  orders: number;
  revenue: number;
  jastipFee: number;
}
```

### 2.3 Top Items (`/top-items`)

**Query Params:**
- `limit`: number (default: 10)
- `dateFrom`, `dateTo`, `tenantId`

**Response:**

```typescript
interface TopItem {
  menuItemId: string;
  name: string;
  category: string;
  quantity: number;       // total units sold
  orderCount: number;     // number of orders containing this item
  revenue: number;        // total revenue
}
```

### 2.4 By Category (`/by-category`)

**Response:**

```typescript
interface CategoryAnalytics {
  category: string;
  orders: number;         // unique orders
  items: number;          // total quantity
  revenue: number;        // subtotal
}
```

### 2.5 Revenue by Restaurant (`/revenue-by-restaurant`)

**SUPER_ADMIN only** (cross-tenant)

**Response:**

```typescript
interface RestaurantRevenue {
  restaurantId: string;
  restaurantName: string;
  orders: number;
  subtotal: number;
  jastipFee: number;
  taxService: number;
  taxCharge: number;
  total: number;          // grand total per restaurant
}
```

---

## 3. Dashboard UI

### 3.1 Current: Overview Page (`/dashboard`)

**Existing Implementation** (`apps/dashboard/src/app/(super-admin)/dashboard/page.tsx`):

- Stats Cards (4-up): Total Tenants, Total Users, Total Orders, Total Revenue
- Sales Chart: Line chart (framer-motion animated)
- Top Items: Table (5 items)
- Quick Actions: Nav cards to other pages
- Recent Orders: Table (5 orders)

**Uses Hooks:**
- `useMe()` returns user and role
- `useTenants()` returns tenant count (Super Admin)
- `useSalesAnalytics({ period: 'daily' })` returns sales summary and chart data
- `useTopItemsAnalytics({ limit: 5 })` returns top items
- `useRevenueByRestaurant()` returns Super Admin only
- `useOrders({ limit: 5 })` returns recent orders

### 3.2 Missing: Analytics Page (`/dashboard/analytics`)

**Page Structure:**

```
/dashboard/analytics                    → AnalyticsPage (main)
/dashboard/analytics/sales              → SalesDeepDive (tab)
/dashboard/analytics/items              → ItemsDeepDive (tab)
/dashboard/analytics/categories         → CategoriesDeepDive (tab)
/dashboard/analytics/restaurants        → RestaurantsDeepDive (tab, Super Admin)
```

### 3.3 AnalyticsPage Layout

**Tabs (Top):**
1. **Penjualan** (Sales) — Time series and KPIs
2. **Menu Terlaris** (Top Items) — Ranked table and chart
3. **Kategori** (Categories) — Breakdown
4. **Restoran** (Restaurants) — Super Admin only

**Global Controls (Above Tabs):**
- Date Range Picker: Presets (7d, 30d, 90d, Custom)
- Period Selector: Daily, Weekly, Monthly (for sales tab)
- Tenant Selector: Super Admin only (multi-select)
- Export Button: CSV for current tab

### 3.4 Tab Details

#### Sales Deep Dive
- KPI row: Total Orders, Total Revenue, Total Jastip Fee, Avg Order Value
- Line chart: Revenue over time (period selector)
- Bar chart: Orders over time
- Table: Date, Orders, Revenue, Jastip Fee, Avg Order Value

#### Top Items Deep Dive
- Bar chart: Top N items by quantity
- Table: Rank, Name, Category, Quantity, Order Count, Revenue
- Filter by category, restaurant

#### Categories Deep Dive
- Pie chart: Revenue by category
- Table: Category, Orders, Items, Revenue
- Drill-down to items in category

#### Restaurants Deep Dive (Super Admin)
- Table: Restaurant, Orders, Subtotal, Jastip Fee, Tax Service, Tax Charge, Total
- Sortable by any column
- Filter by tenant