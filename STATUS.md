# STATUS — Jastip Monorepo (Migration and UI Updates)

Date: 2026-10-28

## Goal

Move provider from Fly.io (free trial ended) to Render (backend) and Neon (PostgreSQL free tier). Update dashboard UI to be more casual.

---

## 1. Infrastructure: Fly.io to Render and Neon

### Database (Neon)
- Project: `gentle-tooth-99901550`, Org: `org-floral-moon-27786415`, Branch: `production`
- Region: `ap-southeast-1` (Singapore)
- Connection string stored in `.env.local` (gitignored)
- Prisma provider changed: `sqlite` to `postgresql`

### Backend (Render Free Tier)
- URL: `https://jastip-backend.onrender.com`
- Health check: `GET /health` returns `{"status":"ok"}`
- Render file: `render.yaml` (blueprint, auto-deploy from GitHub)
- Region: Singapore
- Plan: Free

### Files Changed or Created
| File | Change |
|------|--------|
| `packages/shared-types/prisma/schema.prisma` | `provider = "sqlite"` to `"postgresql"`; remove `@default(cuid())` from `Restaurant.id` and `MenuItem.id` (to keep custom ID from invoice-generator) |
| `apps/backend/Dockerfile` | Multi-stage to single-stage, build in container, pnpm in runner |
| `apps/backend/entrypoint.sh` | `prisma migrate deploy` to `prisma db push` (create tables first time) |
| `render.yaml` | New — Render blueprint config |
| `.dockerignore` | New |
| `neon.ts` | New — Neon config (Postgres service, `auth: false`) |
| `.neon` | New — link Neon project |
| `.env.local` | New — `DATABASE_URL`, `DATABASE_URL_UNPOOLED`, `NEON_BRANCH` (gitignored) |

---

## 2. Database Seeding (Invoice Generator Mock Data)

Seed run on Neon with data from `invoice-generator` (separate project at `C:/Users/Hilman Auzan/Documents/invoice-generator`):

| Data | Count |
|------|-------|
| Tenant | 1 (`Toko Demo`, slug: `demo`) |
| User | 1 (`admin@demo.com`) |
| Restaurant | 19 (`rest1` to `rest19`) |
| Menu Category | 42 |
| Menu Item | 279 (`m1` to `m279`) |
| Settings | 1 |

**Login credentials:**
- Email: `admin@demo.com`
- Password: `password123`
- Role: SUPER_ADMIN

Seed file: `packages/shared-types/prisma/seed.ts` (replaced with invoice-generator data)

Conversion script: `scripts/convert-invoice-data.js` (reads data from invoice-generator, generates `seed.ts`)

---

## 3. Frontend: Dashboard UI Update

### Login Form (`apps/dashboard/src/app/(auth)/login/LoginForm.tsx`)
- Fixed error message showing before submit (first state `String(null)` to `"null"`)
- Demo account changed to `admin@demo.com` / `password123` (matches seed)
- More casual design: background gradient indigo to purple to pink, emoji 📦, larger rounded corners, friendlier copy
- Show and hide password button
- Demo account selector

### Sidebar (`apps/dashboard/src/app/(super-admin)/layout.tsx`)
- Collapse and expand on desktop (icon only when collapsed, `w-16`)
- Sidebar fixed, always visible on desktop
- Collapse button at top right of sidebar header (aligned right, not offside)
- Tenant switcher and user menu only show when expanded
- Mobile: slide-in overlay via hamburger

### Dashboard Page (`apps/dashboard/src/app/(super-admin)/dashboard/page.tsx`)
- Removed duplicate navbar (only one navbar from layout)
- Removed forced padding from `<main>`
- Casual design: gradient background, soft shadows, colored icons, emoji ☕ / 🔥 / 🎁
- Quick actions with hover effect

### Frontend Env
| File | Content |
|------|---------|
| `apps/dashboard/.env.local` | `NEXT_PUBLIC_API_URL=https://jastip-backend.onrender.com` |
| `apps/pos/.env.local` | `NEXT_PUBLIC_API_URL=https://jastip-backend.onrender.com` |

---

## 4. Git

- Repo initialized and committed: `14d32a9` to `6be2e27` (latest)
- Remote: `https://github.com/hilmanauzn/jastip-monorepo.git`
- Branch: `main`
- `.env.local` not committed (in `.gitignore`)

---

## 5. Issues Fixed

| Issue | Cause | Solution |
|-------|-------|----------|
| Docker build fails: `packages/config/tsconfig.json` not found | File is actually `tsconfig.base.json` | Change path in Dockerfile |
| Docker build fails: `packages/config/src` not found | Config package has no `src` folder | Remove COPY line |
| `pnpm run build` fails (turbo filter in container) | Turbo filter works differently in container | Build each package separately (`shared-types`, `auth`, `backend`) |
| `Cannot find module 'express'` | `pnpm install --prod` removes workspace deps | Remove `--prod`, keep all node_modules |
| `pnpm: not found` in runner | pnpm only in builder stage | Single-stage Dockerfile, pnpm in runner |
| `prisma migrate deploy` fails (no migration files) | Migrations not committed to git | Change to `prisma db push` |
| Login error shows on first state | `String(null)` becomes `"null"` (truthy) | Fix `errorMessage` logic |
| Login fails (Invalid credentials) | Demo account does not match database | Change demo account to `admin@demo.com` |
| Two navbars on dashboard | Header duplicated in page and layout | Remove header from page |

---

## 6. Important Notes

- **Render Free Tier**: Auto-sleeps after 15 minutes idle, cold start 30-60 seconds on first access
- **Neon Free Tier**: 0.5 GB storage, compute auto-suspends
- **CORS_ORIGIN**: Must be set in Render Environment Variables if frontend uses custom domain
- **JWT_SECRET**: Must be set in Render Environment Variables
- `.env.local` at root and frontend must not be committed to GitHub

---

## 7. Next Steps (Optional)

- Commit and push all changes to GitHub
- Deploy frontend (dashboard and POS) to Vercel or Netlify
- Set up custom domain on Render
- Set up keep-alive cron to prevent Render auto-sleep (optional)
- Implement POS page (`apps/pos`)

---

Created by: Pi Coding Agent
Session: Migration Fly.io to Render and Neon + Dashboard UI Update