ALTER TABLE orders ADD COLUMN checkout_attempt_hash TEXT, ADD COLUMN checkout_payload_hash TEXT;
CREATE UNIQUE INDEX orders_checkout_attempt_hash_key ON orders (checkout_attempt_hash);
