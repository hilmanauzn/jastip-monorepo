-- PostgreSQL-only constraints yang tidak bisa diekspresikan Prisma schema
-- (partial unique index & CHECK). Aplikasi tetap menjaga aturan yang sama agar
-- salinan SQLite harness (tanpa partial index) berperilaku identik.
-- Jangan jalankan migrasi ini ke database produksi tanpa izin Bos.

-- Satu QRIS aktif per tenant
CREATE UNIQUE INDEX "qris_accounts_one_active_per_tenant"
  ON "qris_accounts" ("tenant_id")
  WHERE "is_active" = true;

-- Satu assignment aktif per order
CREATE UNIQUE INDEX "assignments_one_active_per_order"
  ON "assignments" ("order_id")
  WHERE "status" = 'ACTIVE';

-- Satu Admin Jastiper aktif per tenant (MVP; dilonggarkan untuk multi-admin)
CREATE UNIQUE INDEX "tenant_memberships_one_active_admin_per_tenant"
  ON "tenant_memberships" ("tenant_id")
  WHERE "role" = 'ADMIN_JASTIPER' AND "status" = 'ACTIVE';

-- Satu payment SUBMITTED per order
CREATE UNIQUE INDEX "payments_one_submitted_per_order"
  ON "payments" ("order_id")
  WHERE "status" = 'SUBMITTED';

-- Satu payment VERIFIED per order
CREATE UNIQUE INDEX "payments_one_verified_per_order"
  ON "payments" ("order_id")
  WHERE "status" = 'VERIFIED';

-- Satu domain utama per tenant
CREATE UNIQUE INDEX "domains_one_primary_per_tenant"
  ON "domains" ("tenant_id")
  WHERE "is_primary" = true;

-- CHECK constraints domain data (sesuai docs/DATA_MODEL.md)
ALTER TABLE "tenants"
  ADD CONSTRAINT "tenants_slug_format_chk"
  CHECK ("slug" ~ '^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])?$');

ALTER TABLE "menus"
  ADD CONSTRAINT "menus_scope_check"
  CHECK (
    ("scope" = 'GLOBAL' AND "tenant_id" IS NULL AND "store_id" IS NOT NULL)
    OR ("scope" = 'TENANT_CUSTOM' AND "tenant_id" IS NOT NULL)
  );

ALTER TABLE "menus"
  ADD CONSTRAINT "menus_price_nonneg_chk"
  CHECK ("price" >= 0);

ALTER TABLE "orders"
  ADD CONSTRAINT "orders_totals_chk"
  CHECK (
    "subtotal" >= 0
    AND "jastip_total" >= 0
    AND "grand_total" = "subtotal" + "jastip_total"
  );

ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_values_chk"
  CHECK (
    "quantity" >= 1
    AND "menu_price" >= 0
    AND "jastip_fee_per_item" >= 0
    AND "line_total" = ("menu_price" + "jastip_fee_per_item") * "quantity"
  );

ALTER TABLE "payments"
  ADD CONSTRAINT "payments_amount_positive_chk"
  CHECK ("amount" > 0);
