# PRD-02: Tenant and User Management
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Dokumen ini dibuat untuk konsep lama multi-tenant POS resto dan tidak berlaku.
> Konsep produk sudah direset menjadi platform multi-tenant white-label jastip.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Domain**: Tenant and User Management (Super Admin only)  
**Status**: Backend Done, Dashboard UI 404 (`/dashboard/tenants`), POS N/A  
**Priority**: High (Super Admin needs to manage tenants)  
**Last Updated**: 2025-10-28

---

## 1. Overview

Super Admin interface to manage multi-tenancy: create, edit, disable tenants, view tenant stats, and manage users within each tenant. This is the only domain restricted to SUPER_ADMIN role.

---

## 2. Backend API (`apps/backend/src/routes/tenants.ts`, `users.ts`)

### 2.1 Tenant Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/tenants` | Yes | SUPER_ADMIN | Paginated list with stats |
| GET | `/api/tenants/:id` | Yes | SUPER_ADMIN | Tenant detail and stats |
| POST | `/api/tenants` | Yes | SUPER_ADMIN | Create new tenant |
| PATCH | `/api/tenants/:id` | Yes | SUPER_ADMIN | Update tenant |
| DELETE | `/api/tenants/:id` | Yes | SUPER_ADMIN | Soft delete (deactivate) |
| GET | `/api/tenants/:id/stats` | Yes | SUPER_ADMIN | Aggregated stats |

### 2.2 User Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/users` | Yes | SUPER_ADMIN, ADMIN_TENANT | Paginated list (scoped to tenant) |
| GET | `/api/users/:id` | Yes | SUPER_ADMIN, ADMIN_TENANT | User detail |
| POST | `/api/users` | Yes | SUPER_ADMIN, ADMIN_TENANT | Create user (validates tenant) |
| PATCH | `/api/users/:id` | Yes | SUPER_ADMIN, ADMIN_TENANT | Update user |
| DELETE | `/api/users/:id` | Yes | SUPER_ADMIN, ADMIN_TENANT | Soft delete (deactivate) |

### 2.3 Query Parameters

**Tenants List:**
- `page` (default: 1)
- `limit` (default: 20)
- `search` (name, slug)
- `isActive` (true or false)

**Users List:**
- `page`, `limit`, `search` (name, email)
- `role` (SUPER_ADMIN, ADMIN_TENANT, STAFF)
- `tenantId` (SUPER_ADMIN only; ADMIN_TENANT forced to own tenant)

### 2.4 Tenant Stats (per tenant)

```typescript
interface TenantStats {
  totalRestaurants: number;
  activeRestaurants: number;
  totalMenuItems: number;
  totalUsers: number;
  totalOrders: number;
  totalRevenue: number;      // last 30 days
  totalJastipFee: number;    // last 30 days
  ordersToday: number;
  revenueToday: number;
}
```

---

## 3. Data Model (Prisma)

```prisma
model Tenant {
  id        String   @id @default(cuid())
  name      String
  slug      String   @unique        // used for subdomain: {slug}.jastip.com
  domain    String?  @unique        // custom domain
  logoUrl   String?
  settings  String?  // JSON: { timezone, currency, etc }
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  users           User[]
  restaurants     Restaurant[]
  menus           MenuItem[]
  orders          Order[]
  jastipRule      JastipRuleTenant?
  jastipOverrides JastipOverride[]
  menuCategories  MenuCategory[]
  customers       Customer[]
  settingsModel   Settings?
}

model User {
  id            String   @id @default(cuid())
  email         String   @unique
  passwordHash  String
  name          String
  role          String   @default("STAFF") // SUPER_ADMIN, ADMIN_TENANT, STAFF
  tenantId      String
  tenant        Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  lastLoginAt   DateTime?
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([tenantId])
  @@index([email])
}
```

---

## 4. Dashboard UI (Missing - `/dashboard/tenants`)

### 4.1 Page Structure

```
/dashboard/tenants                    → TenantListPage (Super Admin)
/dashboard/tenants/new                → TenantFormPage (Create)
/dashboard/tenants/:id                → TenantDetailPage (View and Edit)
/dashboard/tenants/:id/users          → UserListPage (scoped to tenant)
/dashboard/tenants/:id/users/new      → UserFormPage (Create)
/dashboard/tenants/:id/users/:userId  → UserDetailPage (View and Edit)
```

### 4.2 TenantListPage

**Layout**: Table with actions

| Column | Type | Sortable | Filterable |
|--------|------|----------|------------|
| Name | Text | Yes | Yes |
| Slug | Text | Yes | Yes |
| Domain | Text | No | No |
| Status | Badge (Active or Inactive) | Yes | Yes |
| Restaurants | Number | Yes | No |
| Users | Number | Yes | No |
| Orders (30d) | Number | Yes | No |
| Revenue (30d) | Currency | Yes | No |
| Created | Date | Yes | No |
| Actions | Dropdown | — | — |

**Actions per row:**
- View Detail goes to `/dashboard/tenants/:id`
- Edit goes to Modal or `/dashboard/tenants/:id/edit`
- Activate or Deactivate uses PATCH `/api/tenants/:id`
- Manage Users goes to `/dashboard/tenants/:id/users`

**Header Actions:**
- Create Tenant button
- Search input
- Status filter
- Pagination controls

### 4.3 TenantDetailPage

- Shows tenant info (name, slug, domain, logo, status)
- Stats cards (from `TenantStats`)
- Tabs: Restaurants, Users, Rules, Settings
- Edit button opens form modal

### 4.4 UserListPage and UserFormPage

- Table: Name, Email, Role, Status, Last Login, Actions
- Role dropdown: ADMIN_TENANT, STAFF (SUPER_ADMIN not creatable here)
- Form validation: email unique, password min 6 chars
- Soft delete sets `isActive = false`