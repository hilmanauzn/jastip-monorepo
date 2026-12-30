BEGIN;
ALTER TABLE orders ADD CONSTRAINT orders_state_chk CHECK (
  status IN ('WAITING_PAYMENT','PAYMENT_VERIFIED','READY_TO_PROCESS','IN_PROCESS','PURCHASE_PROOF_UPLOADED','COMPLETED','FAILED_EXPIRED')
  AND (status = 'FAILED_EXPIRED') = (failed_at IS NOT NULL)
  AND (status = 'COMPLETED') = (completed_at IS NOT NULL)
  AND (status IN ('WAITING_PAYMENT','FAILED_EXPIRED') OR paid_verified_at IS NOT NULL)
  AND (status IN ('WAITING_PAYMENT','PAYMENT_VERIFIED','FAILED_EXPIRED') OR ready_at IS NOT NULL)
  AND (status NOT IN ('IN_PROCESS','PURCHASE_PROOF_UPLOADED','COMPLETED') OR processing_started_at IS NOT NULL)
  AND (status NOT IN ('PURCHASE_PROOF_UPLOADED','COMPLETED') OR proof_uploaded_at IS NOT NULL)
);
ALTER TABLE payments ADD CONSTRAINT payments_state_chk CHECK (
  status IN ('SUBMITTED','VERIFIED','REJECTED')
  AND (status = 'VERIFIED') = (verified_at IS NOT NULL)
  AND (status = 'REJECTED') = (rejected_at IS NOT NULL)
  AND (status = 'REJECTED') = (rejection_reason IS NOT NULL)
  AND (status = 'VERIFIED' OR verified_by_user_id IS NULL)
  AND (status = 'REJECTED' OR rejected_by_user_id IS NULL)
);
ALTER TABLE assignments ADD CONSTRAINT assignments_state_chk CHECK (
  source IN ('MANUAL_ASSIGN','POOL_CLAIM','SELF')
  AND status IN ('ACTIVE','RELEASED','COMPLETED','CANCELLED')
  AND (status <> 'RELEASED' OR released_at IS NOT NULL)
  AND (status NOT IN ('ACTIVE','COMPLETED') OR released_at IS NULL)
);
CREATE UNIQUE INDEX payments_one_live_per_order ON payments (order_id)
  WHERE status IN ('SUBMITTED','VERIFIED');
CREATE UNIQUE INDEX assignments_one_final_per_order ON assignments (order_id)
  WHERE status IN ('ACTIVE','COMPLETED');
COMMIT;
