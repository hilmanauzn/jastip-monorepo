# PRD-04: Jastip Rules Engine
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Dokumen ini dibuat untuk konsep lama multi-tenant POS resto dan tidak berlaku.
> Konsep produk sudah direset menjadi platform multi-tenant white-label jastip.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Domain**: Jastip Rules (Business Logic Core)  
**Status**: Backend Done, Dashboard UI 404 (`/dashboard/rules`, `/dashboard/global-rules`), POS Partial (preview calculation)  
**Priority**: Critical (Unique business logic, revenue-impacting)  
**Last Updated**: 2025-10-28

---

## 1. Overview

The Jastip Rules Engine calculates the "jastip fee" — a service fee applied per restaurant or order based on configurable rules. This is the core differentiator of the platform. Rules cascade: Global to Tenant to Restaurant Override to Menu Item Special.

---

## 2. Rule Types

| Type | Code | Description | Formula |
|------|------|-------------|---------|
| Per Unit | `PER_UNIT` | Fee per item unit | `qty × fee` |
| Per Multiple | `PER_MULTIPLE` | Fee per N items (batch) | `ceil(qty / multiple) × fee` |
| Per Order | `PER_ORDER` | Flat fee per order (per restaurant) | `fee` |
| Tiered | `TIERED` | Different fees per quantity bracket | Sum of tier fees |

### Parameters

| Parameter | Applies To | Description |
|-----------|------------|-------------|
| `fee` | All | Base fee in IDR cents |
| `multiple` | `PER_MULTIPLE` | Batch size (for example, 6 = fee per 6 items) |
| `appliesTo` | All | `ALL` or `INCLUDE_JASTIP` (only items with `includeJastip=true`) |
| `minOrderQty` | All | Minimum quantity to trigger fee |
| `maxFee` | All | Cap total fee (optional) |
| `tiers` | `TIERED` | Array of `{ minQty, maxQty?, fee }` |

---

## 3. Backend API (`apps/backend/src/routes/jastip-rules.ts`)

### 3.1 Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/jastip-rules/global` | Yes | All | Get active global rule |
| PATCH | `/api/jastip-rules/global` | Yes | SUPER_ADMIN | Update global rule |
| GET | `/api/jastip-rules/tenant` | Yes | ADMIN_TENANT, SUPER_ADMIN | Get tenant rule (falls back to global) |
| PATCH | `/api/jastip-rules/tenant` | Yes | ADMIN_TENANT, SUPER_ADMIN | Update tenant rule |

### 3.2 Global Rule (Super Admin Only)

```typescript
interface JastipRuleGlobal {
  id: string;
  type: 'PER_UNIT' | 'PER_MULTIPLE' | 'PER_ORDER' | 'TIERED';
  multiple: number;           // default: 6
  fee: number;                // IDR cents
  appliesTo: 'ALL' | 'INCLUDE_JASTIP';
  minOrderQty: number;        // default: 1
  maxFee: number | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}
```

### 3.3 Tenant Rule

```typescript
interface JastipRuleTenant {
  id: string;
  tenantId: string;
  type?: 'PER_UNIT' | 'PER_MULTIPLE' | 'PER_ORDER' | 'TIERED';
  multiple?: number;
  fee?: number;
  appliesTo?: 'ALL' | 'INCLUDE_JASTIP';
  minOrderQty?: number;
  maxFee?: number | null;
  useGlobalRule: boolean;     // true = inherit global, false = use tenant values
  createdAt: Date;
  updatedAt: Date;
}
```

### 3.4 Tiered Rule (JastipRuleTier)

```prisma
model JastipRuleTier {
  id        String   @id @default(cuid())
  ruleId    String   // references JastipRuleGlobal or JastipRuleTenant
  minQty    Int
  maxQty    Int?     // null = unlimited
  fee       Int
  createdAt DateTime @default(now())
}
```

---

## 4. Calculation Logic (Backend: `orders.ts` to `preview` and `create`)

### 4.1 Per-Restaurant Grouping

Orders are split by restaurant. Each restaurant gets its own fee calculation.

```typescript
// For each restaurant in order:
const qtyIncludeJastip = items
  .filter(i => i.includeJastip)
  .reduce((sum, i) => sum + i.quantity, 0);

if (qtyIncludeJastip < minOrderQty) {
  jastipFee = 0;
} else {
  switch (rule.type) {
    case 'PER_UNIT':
      jastipFee = qtyIncludeJastip * fee;
      break;
    case 'PER_MULTIPLE':
      const batches = Math.ceil(qtyIncludeJastip / multiple);
      jastipFee = batches * fee;
      break;
    case 'PER_ORDER':
      jastipFee = fee;
      break;
    case 'TIERED':
      // Sum tiers: each tier applies to qty in its range
      jastipFee = calculateTieredFee(qtyIncludeJastip, tiers);
      break;
  }
}

// Apply maxFee cap
if (maxFee && jastipFee > maxFee) jastipFee = maxFee;

// Override priority
const finalFee = overrideFee ?? jastipFee;
```

### 4.2 Tax Calculation

```typescript
const taxServiceAmount = Math.round((subtotal * taxService) / 100);
const taxChargeAmount = Math.round((subtotal * taxCharge) / 100);
```

### 4.3 Order Totals

```
subtotal = Sum of (item.price × item.quantity)
jastipFeeTotal = Sum of (restaurant.finalFee)
taxServiceTotal = Sum of (restaurant.taxServiceAmount)
taxChargeTotal = Sum of (restaurant.taxChargeAmount)
grandTotal = subtotal + jastipFeeTotal + taxServiceTotal + taxChargeTotal + ongkir
```

---

## 5. Dashboard UI (Missing)

### 5.1 Global Rules Page (`/dashboard/global-rules`) — Super Admin

- Form: Type selector, Fee, Multiple, Applies To, Min Order Qty, Max Fee, Active toggle
- Preview calculator: input quantity, shows calculated fee
- Tiered editor: add or remove tiers (minQty, maxQty, fee)

### 5.2 Tenant Rules Page (`/dashboard/rules`) — Admin Tenant

- Shows current effective rule (global or tenant)
- If `useGlobalRule` true: read-only view of global with "Customize" button
- If `useGlobalRule` false: editable form same as global
- Preview calculator

### 5.3 Restaurant Overrides (in Restaurant Detail)

- Per-restaurant fee override input
- Shows effective fee (override or calculated)
- Clear override button