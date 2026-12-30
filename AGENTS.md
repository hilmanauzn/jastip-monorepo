# AGENTS.md — AI harness & working agreement

This repo ships an executable harness for AI agents (and humans):
`pnpm harness`. It is the definition of done for any code change.

## Stack (current reality)

| App | Stack | Runtime target |
|---|---|---|
| `apps/backend` | Express 4 + Prisma 5 + JWT (`@jastip/auth`) | Render (Docker), PostgreSQL on Neon |
| `apps/dashboard` | Next.js 14 App Router | Vercel / local |
| `apps/pos` | Next.js 14 App Router | Vercel / local (`/` is the POS page) |
| `packages/shared-types` | Prisma schema (PostgreSQL) + TS types + seed | single source of truth |
| `packages/auth` | jose JWT + bcrypt + RBAC permissions | workspace |
| `packages/api-client` | fetch client + React Query hooks | workspace |
| `packages/ui` | shared components + Storybook | workspace |
| `packages/config` | tsconfig base, eslint, prettier, tailwind | workspace |

Seeded demo data (`packages/shared-types/prisma/seed.ts`): tenant `demo`,
login `admin@demo.com` / `password123` (SUPER_ADMIN), 19 restaurants,
279 menu items, 1 global jastip rule (PER_MULTIPLE, multiple 6, fee 15000).

## Harness

```bash
pnpm install --frozen-lockfile    # once
pnpm harness                      # all layers
pnpm harness --only=links,web     # fast loop on routing
pnpm harness --only=api           # API behaviour only
pnpm harness --only=design        # docs/mockups/inventory/tokens/contrast/Storybook
pnpm harness --skip-build         # reuse existing dist/.next
node scripts/harness/verify.mjs --help
```

Zero external dependencies, fully offline (localhost only), exit code 0 only
when every check passes. `--json` prints machine-readable results on stdout
(logs on stderr). `--keep` keeps the temporary SQLite database.

### Layers

| Layer | What it enforces |
|---|---|
| `build` | Every shared package compiles (`tsc`), backend typechecks (`tsc --noEmit`), both Next apps build. |
| `links` | Every internal link literal (`href`, `to:`, `router.push/replace`, `redirect`, `new URL`, `|| '/fallback'`) and every `middleware.ts` matcher base resolves to a built page route from `.next/app-path-routes-manifest.json`. |
| `web` | Boots `next start` for dashboard and POS; every built page route (dynamic segments sampled as `harness-id`) and every linked static target must not 404/5xx. |
| `api` | Boots `apps/backend/src/index.ts` (via tsx) against a throwaway **SQLite** copy of the Postgres schema, seeded with the real seed, then asserts: login/refresh, anonymous rejection (401/403, never crash), RBAC (STAFF cannot mutate menus/restaurants/orders/customers/settings/rules/users; ADMIN_TENANT cannot touch tenants/global rules; cross-tenant user access → 404), no `passwordHash` leak, tenant CRUD + stats, user create/role filter, restaurant/menu/customer create (catches missing `id` default), order preview totals (20000 + jastip 15000 + ongkir 5000 = 40000), order create/status, settings, tenant rules, analytics. |
| `design` | Version + Last Updated sync across `DESIGN.md`, app `DESIGN.md`s, `UI_RULES.md`, `tokens.ts`; visual mockups in `design/mockups/*.svg` exist, are indexed, valid static SVG (no script/external); `UI_RULES.md` component inventory matches every component file, Storybook column matches story files, all components exported from `packages/ui/src/index.ts`, all 20 High/Medium PRD components have stories; token groups load; WCAG AA contrast for token pairs and light-mode CSS variables in both apps + Storybook; `@jastip/ui` Storybook builds (stories compile). |

API layer details:
- It temporarily writes `packages/shared-types/prisma/.harness-schema.prisma`
  (provider `sqlite`), generates the Prisma client from it, runs `db push` on a
  temp file, seeds, tests, then **regenerates the Postgres client** and deletes
  the temp schema in `finally`.
- Do not run the harness concurrently with a dev server that depends on the
  generated Prisma client. If a run is killed mid-way, restore with
  `pnpm --filter @jastip/shared-types db:generate`.
- Because the DB is SQLite, Postgres-only behaviour (`mode: 'insensitive'`
  filters, raw SQL) is **not** exercised; keep API tests free of it. Real
  Postgres is verified on Render/Neon.
- When a backend crash kills the process, the test is marked failed with the
  crash line and the server is restarted for the remaining tests.
- Test data created at runtime: tenants `harness-a`, `harness-b`; users
  `admin-a@harness.test`, `staff-a@harness.test`, `admin-b@harness.test`
  (password `harness123`). Fresh DB every run.

### Definition of done

1. `pnpm harness` is green after your last edit (or the skip reason is stated).
2. Bug fixes get a harness check that fails before the fix and passes after;
   intentional contract changes update the harness expectation in the same change.
3. Never commit `.harness-schema.prisma`, temp DBs, `.env*`, `.neon`, or
   `*.db-journal`.

## Subagents & orchestrator (omp)

Project agents live in `.omp/agents/*.md` (discovered by omp; first-wins over
user/bundled agents). Start the omp session from the repo root
(`/home/hilmanauz/Documents/jastip-monorepo` or wherever it is cloned) —
project `.omp/` discovery only reads the current working directory. Project
settings `.omp/config.yml` raise `task.maxRecursionDepth` to 2 so an
orchestrator (depth 1) can spawn specialists (depth 2).

| Agent | Tools | Spawns | Owns |
|---|---|---|---|
| `orchestrator` | read-only + `bash` + `task`/`wait` | `scout`, `designer`, `programmer`, `implementer`, `harness-verifier`, `reviewer`, `security-reviewer`, `product-manager` | Planning, slicing, delegation, integration, final harness gate. Never edits app code. |
| `designer` | read + edit/write + `bash` + `lsp`/`ast_edit` | none | Design system & UX: `DESIGN.md`, `apps/*/DESIGN.md`, `packages/ui/UI_RULES.md`, `tokens.ts`, `design/mockups/*.svg`, UI components/stories; version/date sync, WCAG AA contrast, `pnpm harness --only=design`; never business logic/backend. |
| `programmer` | read + edit/write + `bash` + `lsp`/`ast_edit` | none | Features/fixes in `apps/**` and `packages/**` per PRD & DESIGN; focused checks only, full gate goes to `harness-verifier`/`orchestrator`; never edits design docs/PRDs. |
| `product-manager` | read + edit/write + `bash` | none | Owns `PRD-01..08`, `PROJECT_PLAN.md`, `STATUS.md`, `QUICK_REFERENCE.md`; guards scope, priorities, acceptance criteria; never edits product code. |
| `implementer` | read + edit/write + `bash` + `lsp`/`ast_edit` | none | One bounded code slice; scoped checks only, no full harness. |
| `harness-verifier` | read + edit/write + `bash` | none | `scripts/harness/**` and `AGENTS.md`; runs layers, adds regression checks, never edits product code. |
| `scout` / `reviewer` / `security-reviewer` | bundled read-only | bundled | Exploration, diff review, security audit. |

Flow: main session → `orchestrator` → parallel slices (`designer` for design
system/UX, `programmer`/`implementer` for product code) with disjoint write
sets → `harness-verifier`/`reviewer` → orchestrator runs the
full `pnpm harness` after the last edit. Shared contracts (Prisma schema,
`packages/auth` permissions, API shapes, route URLs) are changed sequentially,
never in parallel. Children get no conversation context: every `task` call
must carry the full slice brief, owned files, acceptance checks, and relevant
harness failures with `file:line`.

Invoke from an omp session:
```json
{
  "context": "Repo: jastip-monorepo. Read AGENTS.md. Gate on pnpm harness.",
  "tasks": [
    {
      "agent": "orchestrator",
      "name": "Orchestrate",
      "task": "<goal, constraints, acceptance>",
      "solutionSpace": "one fix: <cause and files given | cause open>"
    }
  ]
}
```
If a custom agent is edited, re-spawn it — discovery reloads from disk per
spawn. Do not set `task.maxRecursionDepth` above 2: the hierarchy is three
levels (main → orchestrator → worker) and workers are leaves by design.

## Invariants to keep (target contract)

1. **Single Prisma schema**: `packages/shared-types/prisma/schema.prisma` is the
   source of truth (PostgreSQL, Neon). `apps/backend/prisma/*` is a stale SQLite
   copy — do not edit it for feature work; consolidate/remove it instead.
2. **IDs**: `Restaurant.id` and `MenuItem.id` have no `@default(...)` (external
   invoice IDs `rest1..rest19`, `m1..m279` are preserved). Every create path
   must either supply an explicit unique id or the schema must add a default —
   keep the two in sync with all create call sites (`restaurants.ts`, `menu.ts`
   create + bulk, seeds) and let the harness `restaurants/menu create` checks pass.
3. **RBAC is per action**: `packages/auth/src/index.ts` is the single permission
   map. A `*:read` permission never authorizes create/update/delete. Every
   mutating route checks its own `x:create|update|delete` permission; STAFF has
   read on menu/restaurant/order/customer + order/customer create + order update
   + analytics:read. Only SUPER_ADMIN manages tenants and global rules.
4. **Tenant scoping**: every query is scoped by `tenantId` (from JWT for
   non-SUPER_ADMIN; from `?tenantId=` / body only for SUPER_ADMIN). Cross-tenant
   access returns 404, not 500 or 403. Never trust body `tenantId` from
   non-SUPER_ADMIN.
5. **HTTP error contract**: Express 4 does not catch async handler rejections —
   an escaped throw kills the process. Handlers must respond: 400 validation
   (zod), 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict.
   All routes require auth unless explicitly public; auth guard before touching
   `req.user`.
6. **Route URLs**: Next route groups `(super-admin)` / `(pos)` add no URL
   segment. Dashboard pages live at `/dashboard`, `/tenants`, `/tenants/...`;
   POS page is `/` and `/login`. Keep `href`/`router.push`/`redirect`/
   middleware matchers consistent with the built route manifest.
7. **Auth tokens**: access token 15m, refresh 7d; `JWT_SECRET` must be required
   in production (no hardcoded fallback). Never serialize `passwordHash`.
8. **Prisma client**: one shared `PrismaClient` per process (export from a
   shared module), not one per route file. Server holds many connections otherwise.
9. **Design system stays in sync**: `DESIGN.md`, `apps/*/DESIGN.md`,
   `packages/ui/UI_RULES.md`, and `packages/ui/src/design-system/tokens.ts`
   share one version + date. Visual mockups live in `design/mockups/*.svg`
   (indexed by `design/README.md`). New components must be exported from
   `packages/ui/src/index.ts`, documented in the `UI_RULES.md` section 3.1
   table, and have a `*.stories.tsx`. White-text action pairings stay AA:
   primary-700 (#0f766e), accent-700 (#c2410c), success-700 (#15803d),
   warning-700 (#b45309), error-600 (#dc2626); muted text slate-500
   (#64748b). Changing tokens/CSS requires updating docs + mockups and keeping
   `pnpm harness --only=design` green.

## Useful commands

```bash
pnpm dev                                   # turbo dev (all)
pnpm --filter @jastip/shared-types db:generate
pnpm --filter @jastip/shared-types db:push
pnpm --filter @jastip/shared-types db:seed
cd apps/dashboard && pnpm dev              # port 3000
cd apps/pos && pnpm dev                    # port 4001
cd apps/backend && pnpm dev                # port 8080 (tsx watch)
```

Environment (never commit): backend `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN`,
`PORT`; frontends `NEXT_PUBLIC_API_URL`.

## Harness source map

```
scripts/harness/
  verify.mjs          # CLI + layer orchestration
  lib.mjs             # run/spawn/http/reporter helpers
  tokens-probe.ts     # loads packages/ui tokens for the design layer
  layers/build.mjs    # tsc + next build
  layers/links.mjs    # link + middleware matcher scan vs route manifest
  layers/web.mjs      # next start route/link smoke
  layers/api.mjs      # SQLite-backed backend contract tests
  layers/design.mjs   # docs/mockups/inventory/tokens/contrast/Storybook
```

Add checks in the relevant layer. Keep them deterministic, isolated, and
capable of failing for a plausible consumer-visible bug (no tautologies or
source-text greps).
