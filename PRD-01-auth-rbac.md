# PRD-01: Auth and RBAC (Authentication and Role-Based Access Control)
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Dokumen ini dibuat untuk konsep lama multi-tenant POS resto dan tidak berlaku.
> Konsep produk sudah direset menjadi platform multi-tenant white-label jastip.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Domain**: Auth and RBAC  
**Status**: Backend Done, Dashboard Login Done, POS Login Done  
**Priority**: Foundation (must work before other domains)  
**Last Updated**: 2025-10-28

---

## 1. Overview

Authentication system for multi-tenant Jastip platform. Supports three roles with hierarchical permissions across Super Admin, Admin Tenant, and Staff. Uses JWT (access and refresh tokens) with httpOnly cookies.

---

## 2. Backend API (`apps/backend/src/routes/auth.ts`)

### 2.1 Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| POST | `/api/auth/login` | No | Public | Login email and password returns access and refresh tokens |
| POST | `/api/auth/refresh` | No | Public | Refresh access token using refresh token |
| GET | `/api/auth/me` | Yes | All | Get current user profile and tenant info |
| POST | `/api/auth/logout` | Yes | All | Clear cookies |
| POST | `/api/auth/register` | Yes | SUPER_ADMIN | Create new user (admin or staff) |

### 2.2 Token Strategy

| Token | TTL | Storage | Usage |
|-------|-----|---------|-------|
| Access Token | 15 min | httpOnly cookie and response body | Authorization header |
| Refresh Token | 7 days | httpOnly cookie | Token rotation |

### 2.3 Password Policy

- Minimum 6 characters
- bcrypt cost factor: 12

### 2.4 Role Hierarchy

```
SUPER_ADMIN (level 3)
  Can manage all tenants, users, global rules
ADMIN_TENANT (level 2)
  Can manage own tenant: restaurants, menu, rules, orders, analytics
STAFF (level 1)
  Read-only dashboard, create orders in POS
```

### 2.5 Permission Matrix (from `@jastip/auth`)

| Permission | SUPER_ADMIN | ADMIN_TENANT | STAFF |
|------------|-------------|--------------|-------|
| `tenant:read` | Yes | No | No |
| `tenant:create` | Yes | No | No |
| `tenant:update` | Yes | No | No |
| `tenant:delete` | Yes | No | No |
| `user:read` | Yes | Yes (own tenant) | No |
| `user:create` | Yes | Yes (own tenant) | No |
| `user:update` | Yes | Yes (own tenant) | No |
| `user:delete` | Yes | Yes (own tenant) | No |
| `restaurant:read` | Yes | Yes | Yes |
| `restaurant:create` | Yes | Yes | No |
| `restaurant:update` | Yes | Yes | No |
| `restaurant:delete` | Yes | Yes | No |
| `menu:read` | Yes | Yes | Yes |
| `menu:create` | Yes | Yes | No |
| `menu:update` | Yes | Yes | No |
| `menu:delete` | Yes | Yes | No |
| `order:read` | Yes | Yes | Yes |
| `order:create` | Yes | Yes | Yes |
| `order:update` | Yes | Yes | Yes |
| `order:delete` | Yes | Yes | No |
| `rule:read` | Yes | Yes | No |
| `rule:update` | Yes | Yes | No |
| `analytics:read` | Yes | Yes | Yes |
| `settings:read` | Yes | Yes | No |
| `settings:update` | Yes | Yes | No |

---

## 3. Data Model (Prisma)

```prisma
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

model Tenant {
  id        String   @id @default(cuid())
  name      String
  slug      String   @unique
  domain    String?  @unique
  logoUrl   String?
  settings  String?  // JSON string
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  users     User[]
}
```

---

## 4. Dashboard UI (`apps/dashboard/src/app/(auth)/login/`)

### 4.1 Current Implementation (`LoginForm.tsx`)

- Design: Casual gradient background (indigo to purple to pink), emoji 📦, rounded corners
- Features:
  - Email and password form with validation
  - Show and hide password toggle
  - Demo account selector (prefills `admin@demo.com` and `password123`)
  - Error message handling (fixed: first-state `String(null)` bug)
  - Redirect to `/dashboard` on success

### 4.2 Routes

| Route | Component | Auth Guard |
|-------|-----------|------------|
| `/login` | `LoginForm` | Redirect to `/dashboard` if authenticated |
| `/dashboard/*` | SuperAdminLayout | Redirect to `/login` if not authenticated |

### 4.3 Auth Flow

```
User visits /dashboard
SuperAdminLayout useEffect checks useMe()
If no user or error: localStorage.clear(), router.push('/login')
Login page: POST /api/auth/login
Set httpOnly cookies and localStorage tenant_slug
Redirect to /dashboard, router.refresh()
```