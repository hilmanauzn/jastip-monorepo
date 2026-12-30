# PRD-08: Settings and Configuration
>
> **USANG — KONSEP LAMA POS RESTO (2026-12-30).**
> Dokumen ini dibuat untuk konsep lama multi-tenant POS resto dan tidak berlaku.
> Konsep produk sudah direset menjadi platform multi-tenant white-label jastip.
> Lihat `PRD.md`, `docs/DATA_MODEL.md`, `docs/API.md`, dan `docs/PAGES.md`.

**Domain**: Settings (Tenant and App Configuration)  
**Status**: Backend Done, Dashboard UI 404 (`/dashboard/settings`), POS Settings Missing  
**Priority**: Medium (Operational configuration)  
**Last Updated**: 2025-10-28

---

## 1. Overview

Settings domain covers tenant-level configuration (branding, operational defaults) and app-level settings (POS hardware, notifications). Backend has generic key-value store. Frontend needs structured forms.

---

## 2. Backend API (`apps/backend/src/routes/settings.ts`)

### 2.1 Endpoints

| Method | Path | Auth | Role | Description |
|--------|------|------|------|-------------|
| GET | `/api/settings` | Yes | ADMIN_TENANT, SUPER_ADMIN | Get tenant settings |
| PATCH | `/api/settings` | Yes | ADMIN_TENANT, SUPER_ADMIN | Update tenant settings |

### 2.2 Settings Model (Prisma)

```prisma
model Settings {
  id        String   @id @default(cuid())
  tenantId  String   @unique
  tenant    Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  data      String   // JSON string
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

### 2.3 Settings JSON Structure

```typescript
interface TenantSettings {
  // Branding
  branding: {
    logoUrl?: string;
    primaryColor?: string;      // hex
    secondaryColor?: string;
    faviconUrl?: string;
  };
  
  // Operational
  operational: {
    timezone: string;           // for example, "Asia/Jakarta"
    currency: string;           // "IDR"
    currencyFormat: string;     // "IDR" or "IDR_SHORT" or "RAW"
    defaultOngkir: number;      // cents
    defaultDestination: string;
    autoConfirmOrders: boolean; // DRAFT to CONFIRMED automatically
    orderNumberPrefix: string;  // "ORD"
  };
  
  // Jastip (overrides rules UI)
  jastip: {
    defaultIncludeJastip: boolean;
    showJastipBreakdown: boolean; // on receipt
  };
  
  // POS Hardware
  pos: {
    printerType: 'thermal_58mm' | 'thermal_80mm' | 'a4' | 'none';
    printerIp?: string;
    printerPort?: number;
    cashDrawerEnabled: boolean;
    barcodeScannerEnabled: boolean;
    customerDisplayEnabled: boolean;
    autoPrintReceipt: boolean;
    printCopies: number;
  };
  
  // Notifications
  notifications: {
    whatsappEnabled: boolean;
    whatsappApiKey?: string;
    whatsappTemplateOrderCreated?: string;
    whatsappTemplateOrderReady?: string;
    emailEnabled: boolean;
    emailSmtpHost?: string;
    emailSmtpPort?: number;
    emailFrom?: string;
  };
  
  // Integrations
  integrations: {
    midtransEnabled: boolean;
    midtransClientKey?: string;
    midtransServerKey?: string;
    xenditEnabled: boolean;
    xenditApiKey?: string;
  };
  
  // Custom Fields
  customFields: {
    orderNotesLabel?: string;
    customerFields?: string[];  // for example, ["alamat", "catatan_khusus"]
  };
}
```

---

## 3. Dashboard UI (Missing - `/dashboard/settings`)

### 3.1 Page Structure

```
/dashboard/settings                    → SettingsPage (tabs)
/dashboard/settings/branding           → BrandingTab
/dashboard/settings/operational        → OperationalTab
/dashboard/settings/jastip             → JastipTab
/dashboard/settings/pos                → POSTab
/dashboard/settings/notifications      → NotificationsTab
/dashboard/settings/integrations       → IntegrationsTab
/dashboard/settings/custom-fields      → CustomFieldsTab
```

### 3.2 SettingsPage Layout

**Sidebar Navigation (Tabs):**
- Branding
- Operasional
- Jastip
- POS and Hardware
- Notifikasi
- Integrasi
- Custom Fields

**Main Content:**
- Form per tab
- Save Changes button (sticky bottom or top-right)
- Unsaved changes warning on navigation

### 3.3 Tab Details

#### BrandingTab
| Field | Type | Notes |
|-------|------|-------|
| Logo | File Upload | Preview, max 500KB, PNG or SVG |
| Primary Color | Color Picker | Hex input and picker |
| Secondary Color | Color Picker | Optional |
| Favicon | File Upload | 32x32, ICO or PNG |

#### OperationalTab
| Field | Type | Notes |
|-------|------|-------|
| Timezone | Select | IANA zones, default Asia/Jakarta |
| Currency | Select | IDR only for now |
| Currency Format | Select | IDR, IDR_SHORT, RAW |
| Default Ongkir | Number (cents) | Default delivery fee |
| Default Destination | Text | Default delivery address |
| Auto Confirm Orders | Toggle | DRAFT goes to CONFIRMED automatically |
| Order Number Prefix | Text | Default "ORD" |

#### JastipTab
| Field | Type | Notes |
|-------|------|-------|
| Default Include Jastip | Toggle | New menu items include jastip by default |
| Show Jastip Breakdown | Toggle | Show fee breakdown on receipt |

#### POSTab
| Field | Type | Notes |
|-------|------|-------|
| Printer Type | Select | thermal_58mm, thermal_80mm, a4, none |
| Printer IP | Text | Network printer IP |
| Printer Port | Number | Default 9100 |
| Cash Drawer Enabled | Toggle | |
| Barcode Scanner Enabled | Toggle | |
| Customer Display Enabled | Toggle | |
| Auto Print Receipt | Toggle | |
| Print Copies | Number | Default 1 |

#### NotificationsTab
| Field | Type | Notes |
|-------|------|-------|
| WhatsApp Enabled | Toggle | |
| WhatsApp API Key | Password | |
| WhatsApp Template Order Created | Text | Template ID |
| WhatsApp Template Order Ready | Text | Template ID |
| Email Enabled | Toggle | |
| Email SMTP Host | Text | |
| Email SMTP Port | Number | |
| Email From | Text | |

#### IntegrationsTab
| Field | Type | Notes |
|-------|------|-------|
| Midtrans Enabled | Toggle | |
| Midtrans Client Key | Password | |
| Midtrans Server Key | Password | |
| Xendit Enabled | Toggle | |
| Xendit API Key | Password | |

#### CustomFieldsTab
| Field | Type | Notes |
|-------|------|-------|
| Order Notes Label | Text | Custom label for notes field |
| Customer Fields | Tag Input | Array of custom field keys |