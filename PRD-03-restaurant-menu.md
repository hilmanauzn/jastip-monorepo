# PRD-03: Restaurant and Menu Management
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Dokumen ini dibuat untuk konsep lama multi-tenant POS resto dan tidak berlaku.
> Konsep produk sudah direset menjadi platform multi-tenant white-label jastip.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Domain**: Restaurant and Menu (Core data for POS and Orders)  
**Status**: Backend Done, Dashboard UI 404 (`/dashboard/menu`), POS Partial (filter and menu grid)  
**Priority**: Critical (POS depends on this)  
**Last Updated**: 2025-10-28

---

## 1. Overview

Manage restaurants and their menus per tenant. This is the core data domain that powers POS ordering, jastip fee calculation, and analytics. Restaurants have jastip fee config (fee, multiple, tax) and can be overridden per tenant.

---

## 2. Backend API (`apps/backend/src/routes/restaurants.ts`, `menu.ts`)

### 2.1 Restaurant Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/restaurants` | Yes | All | Paginated list and jastip override |
| GET | `/api/restaurants/:id` | Yes | All | Detail and active menus |
| POST | `/api/restaurants` | Yes | ADMIN_TENANT, SUPER_ADMIN | Create restaurant |
| PATCH | `/api/restaurants/:id` | Yes | ADMIN_TENANT, SUPER_ADMIN | Update restaurant |
| DELETE | `/api/restaurants/:id` | Yes | ADMIN_TENANT, SUPER_ADMIN | Soft delete (deactivate) |
| POST | `/api/restaurants/:id/jastip-override` | Yes | ADMIN_TENANT, SUPER_ADMIN | Set or override jastip fee |
| DELETE | `/api/restaurants/:id/jastip-override` | Yes | ADMIN_TENANT, SUPER_ADMIN | Remove override |

### 2.2 Menu Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/menu` | Yes | All | Paginated with search and filter |
| GET | `/api/menu/categories` | Yes | All | Unique categories (from MenuCategory and MenuItem) |
| GET | `/api/menu/:id` | Yes | All | Menu item detail |
| POST | `/api/menu` | Yes | ADMIN_TENANT, SUPER_ADMIN | Create menu item |
| PATCH | `/api/menu/:id` | Yes | ADMIN_TENANT, SUPER_ADMIN | Update menu item |
| DELETE | `/api/menu/:id` | Yes | ADMIN_TENANT, SUPER_ADMIN | Soft delete (deactivate) |
| POST | `/api/menu/bulk` | Yes | ADMIN_TENANT, SUPER_ADMIN | Bulk create (CSV or JSON import) |

### 2.3 Query Parameters

**Restaurants:**
- `page`, `limit`, `search` (name), `isActive`

**Menu:**
- `page`, `limit`, `search` (name, description, category)
- `category` (exact match)
- `restaurantId` (filter by restaurant)
- `isAvailable` (true or false)

### 2.4 Restaurant Data

```typescript
interface Restaurant {
  id: string;
  name: string;
  jastipFee: number;        // base fee in IDR cents
  multiple: number;         // quantity multiple for PER_MULTIPLE
  taxService: number;       // percentage (for example, 10 = 10%)
  taxCharge: number;        // percentage
  isActive: boolean;
  tenantId: string;
  createdAt: Date;
  updatedAt: Date;
  _count?: { menus: number };
  jastipOverride?: number | null;  // tenant-specific override fee
}
```

### 2.5 Menu Item Data

```typescript
interface MenuItem {
  id: string;               // custom ID (for example, "m1", "m279") from invoice-generator
  externalId?: string;      // optional external reference
  restaurantId: string;
  name: string;
  description?: string;
  price: number;            // in IDR cents
  category: string;         // free-text category
  includeJastip: boolean;   // whether jastip fee applies
  jastipFeeSpecial?: number; // special fee override for this item
  addons: string[];         // JSON array of addon names
  imageUrl?: string;
  isAvailable: boolean;
  sortOrder: number;
  tenantId: string;
  restaurant?: { id: string; name: string };
}
```

### 2.6 Jastip Override Logic

- Global Rule: `JastipRuleGlobal` (Super Admin only)
- Tenant Rule: `JastipRuleTenant` (per tenant, can use global or custom)
- Restaurant Override: `JastipOverride` (tenant and restaurant specific fee)
- Menu Item Special: `MenuItem.jastipFeeSpecial` (per-item override)

**Priority**: MenuItem.special overrides RestaurantOverride overrides TenantRule overrides GlobalRule

---

## 3. Data Model (Prisma)

```prisma
model Restaurant {
  id          String   @id           // custom ID: "rest1" to "rest19"
  name        String
  jastipFee   Int
  multiple    Int      @default(1)
  taxService  Int      @default(0)
  taxCharge   Int      @default(0)
  isActive    Boolean  @default(true)
  tenantId    String
  tenant      Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt   DateTime @default(now())
  updatedAt   DateTime @updatedAt

  menus       MenuItem[]
  orderItems  OrderItem[]

  @@index([tenantId])
  @@index([tenantId, isActive])
}

model MenuCategory {
  id        String   @id @default(cuid())
  name      String
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  sortOrder Int      @default(0)
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([tenantId, name])
  @@index([tenantId])
}

model MenuItem {
  id               String   @id           // custom ID: "m1" to "m279"
  externalId       String?  @unique
  restaurantId     String
  restaurant       Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  name             String
  description      String?
  price            Int
  category         String
  includeJastip    Boolean  @default(true)
  jastipFeeSpecial Int?
  addons           String   // JSON array
  imageUrl         String?
  isAvailable      Boolean  @default(true)
  sortOrder        Int      @default(0)
  tenantId         String
  tenant           Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  createdAt        DateTime @default(now())
  updatedAt        DateTime @updatedAt

  @@index([tenantId])
  @@index([restaurantId])
  @@index([tenantId, isAvailable])
}
```

---

## 4. Dashboard UI (Missing - `/dashboard/menu`)

### 4.1 Page Structure

```
/dashboard/restaurants                    → RestaurantListPage
/dashboard/restaurants/new                → RestaurantFormPage
/dashboard/restaurants/:id                → RestaurantDetailPage (with jastip override)
/dashboard/menu                           → MenuListPage
/dashboard/menu/new                       → MenuFormPage
/dashboard/menu/:id                       → MenuDetailPage
```

### 4.2 RestaurantListPage

- Table: Name, Jastip Fee, Multiple, Tax Service, Tax Charge, Status, Menus Count, Actions
- Jastip Override button per row (opens modal)
- Filter by active status

### 4.3 MenuListPage

- Grouped by category (tabs or accordion)
- Search across name, description, category
- Filter by restaurant, availability
- Inline edit for price, availability, includeJastip
- Bulk import button (CSV or JSON)

### 4.4 MenuFormPage

- Fields: Restaurant (select), Name, Description, Price (cents), Category (select or new), Include Jastip, Special Jastip Fee (optional), Addons (tags), Image URL, Sort Order, Available toggle
- Validation: price required, category required, price positive integer