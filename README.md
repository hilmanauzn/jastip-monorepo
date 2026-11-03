# Jastip Monorepo

Multi-tenant Jastip Management System with:
- **Backend**: Express + Prisma + SQLite (Fly.io)
- **Dashboard**: Next.js Admin Panel (Vercel)
- **POS**: Next.js Point of Sale (Vercel)

## Project Structure

```
jastip-monorepo/
apps/
  backend/          # Express API Server
  dashboard/        # Next.js Admin Dashboard
  pos/              # Next.js POS/Kasir
packages/
  shared-types/     # Prisma schema + TypeScript types
  ui/               # Shared React components
  api-client/       # React Query hooks + API client
  auth/             # JWT auth utilities
  config/           # Shared configs (TS, ESLint, Tailwind)
turbo.json            # Turborepo config
pnpm-workspace.yaml   # pnpm workspaces
package.json          # Root package.json
```

## Quick Start

### Prerequisites
- Node.js 20+
- pnpm 9+
- Fly.io CLI (for backend)
- Vercel CLI (for dashboard and POS)

### Local Development

```bash
# Install dependencies
pnpm install

# Generate Prisma client
pnpm db:generate

# Start all dev servers
pnpm dev
```

Or run separately:
```bash
# Terminal 1 - Backend
cd apps/backend && pnpm dev

# Terminal 2 - Dashboard
cd apps/dashboard && pnpm dev

# Terminal 3 - POS
cd apps/pos && pnpm dev
```

### Environment Variables

**Backend** (`apps/backend/.env`):
```env
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-secret-key"
CORS_ORIGIN="http://localhost:3000,http://localhost:4000"
NODE_ENV="development"
PORT=8080
```

**Dashboard** (`apps/dashboard/.env.local`):
```env
NEXT_PUBLIC_API_URL="http://localhost:8080"
```

**POS** (`apps/pos/.env.local`):
```env
NEXT_PUBLIC_API_URL="http://localhost:8080"
```

### Database Setup

```bash
# Push schema to database
pnpm db:push

# Run migrations
pnpm db:migrate

# Seed database
pnpm --filter @jastip/shared-types db:seed

# Open Prisma Studio
pnpm db:studio
```

## Deployment

### Backend (Fly.io)
```bash
# Login to Fly.io
flyctl auth login

# Create app and volume
flyctl launch --name jastip-backend --region sin --no-deploy
flyctl volumes create data --size 1 --region sin

# Set secrets
flyctl secrets set DATABASE_URL="file:/data/prod.db"
flyctl secrets set JWT_SECRET="$(openssl rand -base64 32)"
flyctl secrets set CORS_ORIGIN="https://admin.jastip.com,https://toko-a.jastip.com,https://toko-b.jastip.com"

# Deploy
flyctl deploy

# Add custom domains
flyctl certs add api.jastip.com admin.jastip.com toko-a.jastip.com toko-b.jastip.com
```

### Dashboard and POS (Vercel)
```bash
# Login to Vercel
vercel login

# Import projects from GitHub
# Dashboard: apps/dashboard -> admin.jastip.com
# POS: apps/pos -> toko-a.jastip.com, toko-b.jastip.com

# Set environment variables in Vercel dashboard
# NEXT_PUBLIC_API_URL = https://api.jastip.com
```

### GitHub Actions (Auto Deploy)
Set these secrets in GitHub repository settings:
- `FLY_API_TOKEN`
- `DATABASE_URL`
- `JWT_SECRET`
- `CORS_ORIGIN`
- `VERCEL_TOKEN`
- `VERCEL_ORG_ID`
- `VERCEL_DASHBOARD_PROJECT_ID`
- `VERCEL_POS_PROJECT_ID`
- `NEXT_PUBLIC_API_URL`

## Multi-Tenant Architecture

### Tenant Resolution
- Subdomain-based: `toko-a.jastip.com`, `toko-b.jastip.com`
- Header-based: `x-tenant-slug: toko-a`
- JWT claims: `tenantId`, `tenantSlug`