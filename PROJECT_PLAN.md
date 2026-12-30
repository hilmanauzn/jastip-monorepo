# Jastip Monorepo — Project Plan and Progress Documentation
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Rencana proyek ini dibuat untuk konsep lama multi-tenant POS resto dan tidak
> berlaku. Lihat `STATUS.md`, `PRD.md`, dan dokumen turunannya untuk status baru.

**Last Updated**: 2025-10-27  
**Monorepo Path**: `C:/Users/Hilman Auzan/Documents/jastip-monorepo`

---

## Goal

Build a multi-tenant monorepo architecture for 2 stores with:
- Shared dashboard (admin.jastip.com)
- Separate POS per tenant (toko-a.jastip.com, toko-b.jastip.com)
- Backend API (api.jastip.com)
- Role-based access: SUPER_ADMIN, ADMIN_TENANT, STAFF
- Free tier deployment: Fly.io (backend) and Vercel (frontends)

---

## Monorepo Structure

```
jastip-monorepo/
apps/
  backend/          # Express + Prisma (port 8080)
  dashboard/        # Next.js 14 (admin.jastip.com)
  pos/              # Next.js 14 (toko-a.jastip.com, toko-b.jastip.com)
packages/
  shared-types/     # Prisma schema + TypeScript types + seed
  ui/               # Shared React components (Button, Input, Select, etc.)
  api-client/       # Typed API client + React Query hooks
  auth/             # JWT (jose), bcrypt, RBAC permissions
  config/           # Shared ESLint, Prettier, Tailwind, TSConfig
turbo.json
pnpm-workspace.yaml
package.json
```

---

## Completed Tasks

### Backend (apps/backend)
- Express server with CORS, helmet, morgan, compression
- Prisma schema with multi-tenant models:
  - Tenant, User, Restaurant, MenuItem
  - JastipRuleGlobal, JastipRuleTenant, JastipRuleTier
  - Order, OrderItem, Customer, Settings
- Auth routes: login, refresh, me, register
- Tenant routes (SUPER_ADMIN): CRUD and stats
- User routes: CRUD per tenant
- Restaurant routes: CRUD and jastip override
- Menu routes: CRUD, bulk import, categories
- Order routes: CRUD, preview, status and payment updates
- Customer routes: CRUD
- Jastip Rules routes: global, tenant, tier
- Settings routes: get and update
- Analytics routes: sales, top items, by category, by restaurant
- Seed script with 2 tenants, 5 users, 4 restaurants, 17 menu items, sample orders
- Database pushed and seeded successfully
- Backend runs on port 8080
- Build passes (TypeScript compiles without errors)

### Shared Packages
- `@jastip/shared-types`: Prisma schema + TypeScript types + seed
- `@jastip/ui`: Button, Input, Select, Textarea, Card, Table, Badge, utils (cn, formatCurrency)
- `@jastip/api-client`: Axios instance + React Query hooks for all endpoints
- `@jastip/auth`: JWT (jose), bcrypt, RBAC (hasPermission, requireAuth, etc.)
- `@jastip/config`: Shared tooling configs

### Dashboard (apps/dashboard)
- Next.js 14 with App Router
- Login page with Suspense boundary
- Super Admin layout with sidebar and tenant switcher
- Role-based navigation
- Dashboard page with stats, sales chart, top items, quick actions
- Build passes

### POS (apps/pos)
- Next.js 14 with App Router
- Login page with Suspense boundary
- POS page with:
  - Restaurant filter (Select component)
  - Menu categories sidebar
  - Cart with quantity controls
  - Order preview with jastip calculation
  - Customer info form
  - Submit order
- Build passes

### DevOps and Config
- Turborepo config with build pipeline
- GitHub Actions workflow (deploy.yml) for Fly.io and Vercel
- Fly.io config (apps/backend/fly.toml) with scale-to-zero
- Vercel configs (apps/dashboard/vercel.json, apps/pos/vercel.json)
- Dockerfile for backend with openssl for Prisma
- pnpm workspace with 9 packages

---

## Key Technical Decisions

| Decision | Detail |
|----------|--------|
| Custom IDs | Removed `@default(cuid())` from Restaurant and MenuItem to preserve FE mock IDs (rest1-rest19, m1-m279) |
| SQLite-compatible Prisma | No Json type, no native enums (String with validation), JSON stored as String |
| Settings model | `@default(cuid())` with unique tenantId (not singleton) |
| Subdomain routing | `toko-a.jastip.com` to tenant A, `admin.jastip.com` to dashboard, `api.jastip.com` to backend |
| Scale-to-zero | Fly.io: `min_machines_running = 0`, `auto_stop_machines = "stop"` |
| Free tier only | Fly.io free tier plus Vercel free tier equals $0/month |
| CORS | Comma-separated origins: `http://localhost:4000,http://localhost:3000,https://jastip-frontend.fly.dev` |

---

## Demo Credentials (Seeded)

| Role | Email | Password |
|------|-------|----------|
| Super Admin | admin@jastip.com | password123 |
| Admin Toko A | admin@toko-a.com | password123 |
| Staff Toko A | staff@toko-a.com | password123 |
| Admin Toko B | admin@toko-b.com | password123 |
| Staff Toko B | staff@toko-b.com | password123 |

---

## Environment Variables Needed

### Backend (Fly.io secrets)
```bash
DATABASE_URL=file:/data/dev.db
JWT_SECRET=<generate-with-openssl>
CORS_ORIGIN=http://localhost:4000,http://localhost:3000,https://admin.jastip.com,https://toko-a.jastip.com,https://toko-b.jastip.com
```

### Dashboard (Vercel)
```bash
NEXT_PUBLIC_API_URL=https://api.jastip.com
```

### POS (Vercel)
```bash
NEXT_PUBLIC_API_URL=https://api.jastip.com
```

---

## Remaining Tasks (Priority Order)

### 1. Deploy Backend to Fly.io
- Create Fly.io app: `fly apps create jastip-backend-multi`
- Create volume: `fly volumes create data --size 1 --app jastip-backend-multi`
- Set Fly.io secrets (DATABASE_URL, JWT_SECRET, CORS_ORIGIN)
- Deploy: `fly deploy --app jastip-backend-multi`

### 2. Deploy Frontends to Vercel
- Deploy dashboard: `vercel --prod --cwd apps/dashboard`
- Deploy POS: `vercel --prod --cwd apps/pos`
- Configure custom domains

### 3. Configure GitHub Actions Secrets
- FLY_API_TOKEN
- DATABASE_URL
- JWT_SECRET
- CORS_ORIGIN
- VERCEL_TOKEN
- VERCEL_ORG_ID
- VERCEL_DASHBOARD_PROJECT_ID
- VERCEL_POS_PROJECT_ID
- NEXT_PUBLIC_API_URL

### 4. Test Full Multi-Tenant Flow
- Verify subdomain routing
- Verify tenant isolation
- Verify POS order creation
- Verify dashboard analytics