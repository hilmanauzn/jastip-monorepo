# PRD-05: Orders and Customers Management
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Dokumen ini dibuat untuk konsep lama multi-tenant POS resto dan tidak berlaku.
> Konsep produk sudah direset menjadi platform multi-tenant white-label jastip.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Domain**: Orders and Customers (Transactional Core)  
**Status**: Backend Done, Dashboard UI 404 (`/dashboard/orders`), POS Partial (create order)  
**Priority**: Critical (Revenue-generating operations)  
**Last Updated**: 2025-10-28

---

## 1. Overview

Order management is the transactional heart of the platform. Dashboard needs full CRUD plus status and payment workflow. POS creates orders. Customers are lightweight CRM for repeat orders.

---

## 2. Backend API (`apps/backend/src/routes/orders.ts`, `customers.ts`)

### 2.1 Order Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/orders` | Yes | All | Paginated list and filters |
| GET | `/api/orders/:id` | Yes | All | Order detail with items and fees |
| POST | `/api/orders/preview` | Yes | All | Calculate totals before create |
| POST | `/api/orders` | Yes | All | Create order (DRAFT) |
| PATCH | `/api/orders/:id/status` | Yes | All | Update status |
| PATCH | `/api/orders/:id/payment` | Yes | All | Update payment status |
| DELETE | `/api/orders/:id` | Yes | ADMIN_TENANT, SUPER_ADMIN | Soft delete (CANCELLED) |

### 2.2 Customer Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/customers` | Yes | All | Paginated and search |
| GET | `/api/customers/:id` | Yes | All | Customer detail and order history |
| POST | `/api/customers` | Yes | ADMIN_TENANT, SUPER_ADMIN | Create customer |
| PATCH | `/api/customers/:id` | Yes | ADMIN_TENANT, SUPER_ADMIN | Update customer |
| DELETE | `/api/customers/:id` | Yes | ADMIN_TENANT, SUPER_ADMIN | Soft delete |

### 2.3 Order Status Flow

```
DRAFT → CONFIRMED → PREPARING → READY → DELIVERED
  ↓                              ↓
CANCELLED                    (COMPLETED)
```

| Status | Meaning | Who Can Set | Next Valid |
|--------|---------|-------------|------------|
| `DRAFT` | Created, not confirmed | POS, Admin | CONFIRMED, CANCELLED |
| `CONFIRMED` | Kitchen notified | Admin | PREPARING, CANCELLED |
| `PREPARING` | Cooking | Admin | READY, CANCELLED |
| `READY` | Ready for pickup or delivery | Admin | DELIVERED, CANCELLED |
| `DELIVERED` | Completed | Admin | — |
| `CANCELLED` | Cancelled | Admin | — |

### 2.4 Payment Status

| Status | Meaning |
|--------|---------|
| `UNPAID` | Not paid |
| `PARTIAL` | Down payment or installment |
| `PAID` | Fully paid |
| `REFUNDED` | Refunded |

### 2.5 Order Data

```typescript
interface Order {
  id: string;
  orderNumber: string;      // ORD-YYYYMMDD-XXXX
  customerId?: string;
  customer?: Customer;
  customerName: string;     // denormalized
  status: OrderStatus;
  subtotal: number;         // Sum of item.price × qty
  jastipFeeTotal: number;   // Sum of restaurant.finalFee
  taxServiceTotal: number;
  taxChargeTotal: number;
  grandTotal: number;       // subtotal + fees + taxes + ongkir
  ongkir: number;
  destination?: string;
  paymentStatus: PaymentStatus;
  notes?: string;
  tenantId: string;
  items: OrderItem[];
  restaurantFees: OrderRestaurantFee[];
  createdAt: Date;
  updatedAt: Date;
}

interface OrderItem {
  id: string;
  menuItemId?: string;
  menuItem?: MenuItem;
  restaurantId?: string;
  restaurant?: Restaurant;
  name: string;
  description?: string;
  price: number;
  basePrice?: number;
  quantity: number;
  category: string;
  includeJastip: boolean;
  jastipFeeSpecial?: number;
  selectedAddon?: string;
  isManual: boolean;        // manual entry (not from menu)
  subtotal: number;         // price × quantity
}

interface OrderRestaurantFee {
  id: string;
  restaurantId: string;
  restaurantName: string;
  subtotal: number;
  calculatedFee: number;
  overrideFee: number | null;
  finalFee: number;
  taxServiceAmount: number;
  taxChargeAmount: number;
  total: number;
  totalQuantity: number;
  qtyIncludeJastip: number;
  multiple: number;
  batches: number;
}
```

### 2.6 Create Order Input

```typescript
interface CreateOrderInput {
  customerId?: string;
  customerName: string;         // required
  items: OrderItemInput[];
  ongkir?: number;
  destination?: string;
  notes?: string;
  jastipOverrides?: Record<string, number>; // restaurantId to fee
}

interface OrderItemInput {
  menuItemId?: string;
  name: string;
  description?: string;
  price: number;
  basePrice?: number;
  quantity: number;
  category: string;
  includeJastip: boolean;
  jastipFeeSpecial?: number;
  selectedAddon?: string;
  isManual?: boolean;
}
```

---

## 3. Data Model (Prisma)

```prisma
model Order {
  id                String   @id @default(cuid())
  orderNumber       String   @unique
  customerId        String?
  customer          Customer? @relation(fields: [customerId], references: [id], onDelete: SetNull)
  customerName      String
  status            String   @default("DRAFT") // DRAFT, CONFIRMED, PREPARING, READY, DELIVERED, CANCELLED
  subtotal          Int
  jastipFeeTotal    Int
  taxServiceTotal   Int
  taxChargeTotal    Int
  grandTotal        Int
  ongkir            Int      @default(0)
  destination       String?
  paymentStatus     String   @default("UNPAID") // UNPAID, PARTIAL, PAID, REFUNDED
  notes             String?
  tenantId          String
  tenant            Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  items             OrderItem[]
  restaurantFees    OrderRestaurantFee[]
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  @@index([tenantId])
  @@index([tenantId, status])
  @@index([tenantId, createdAt])
}

model OrderItem {
  id                String   @id @default(cuid())
  orderId           String
  order             Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  menuItemId        String?
  menuItem          MenuItem? @relation(fields: [menuItemId], references: [id], onDelete: SetNull)
  restaurantId      String?
  restaurant        Restaurant? @relation(fields: [restaurantId], references: [id], onDelete: SetNull)
  name              String
  description       String?
  price             Int
  basePrice         Int?
  quantity          Int
  category          String
  includeJastip     Boolean  @default(true)
  jastipFeeSpecial  Int?
  selectedAddon     String?
  isManual          Boolean  @default(false)
  subtotal          Int
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  @@index([orderId])
  @@index([menuItemId])
}

model OrderRestaurantFee {
  id                String   @id @default(cuid())
  orderId           String
  order             Order    @relation(fields: [orderId], references: [id], onDelete: Cascade)
  restaurantId      String
  restaurant        Restaurant @relation(fields: [restaurantId], references: [id], onDelete: Cascade)
  subtotal          Int
  calculatedFee     Int
  overrideFee       Int?
  finalFee          Int
  taxServiceAmount  Int
  taxChargeAmount   Int
  total             Int
  totalQuantity     Int
  qtyIncludeJastip  Int
  multiple          Int
  batches           Int
  createdAt         DateTime @default(now())
  updatedAt         DateTime @updatedAt

  @@index([orderId])
  @@index([restaurantId])
}

model Customer {
  id        String   @id @default(cuid())
  name      String
  phone     String?  @unique
  email     String?  @unique
  address   String?
  notes     String?
  tenantId  String
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  orders    Order[]
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([tenantId])
  @@index([phone])
}
```

---

## 4. Dashboard UI (Missing - `/dashboard/orders`)

### 4.1 Page Structure

```
/dashboard/orders                       → OrderListPage
/dashboard/orders/:id                   → OrderDetailPage
/dashboard/customers                    → CustomerListPage
/dashboard/customers/new                → CustomerFormPage
/dashboard/customers/:id                → CustomerDetailPage
```

### 4.2 OrderListPage

- Table: Order Number, Customer, Status (badge), Payment (badge), Grand Total, Date, Actions
- Filters: Status, Payment Status, Date Range, Customer Search
- Actions per row: View Detail, Update Status, Update Payment, Cancel (if not DELIVERED)
- Bulk actions: Export CSV, Bulk Status Update

### 4.3 OrderDetailPage

- Header: Order Number, Status selector, Payment selector, Customer name, Date
- Items table: Name, Qty, Price, Subtotal, Restaurant, Include Jastip, Special Fee
- Restaurant fee breakdown: Subtotal, Calculated Fee, Override, Final Fee, Tax Service, Tax Charge, Total
- Totals: Subtotal, Jastip Fee Total, Tax Service, Tax Charge, Ongkir, Grand Total
- Notes, Destination, Ongkir
- Actions: Update Status, Update Payment, Print Receipt, Cancel Order

### 4.4 CustomerListPage

- Table: Name, Phone, Email, Orders Count, Total Spent, Last Order, Actions
- Search by name, phone, email
- Create Customer button

### 4.5 CustomerDetailPage

- Info card: Name, Phone, Email, Address, Notes
- Order history table (recent 10): Order Number, Date, Status, Grand Total
- Edit button