ALTER TABLE customers RENAME COLUMN session_version TO revoked_through;
ALTER TABLE customers ADD COLUMN login_sequence INTEGER NOT NULL DEFAULT 1;
UPDATE customers SET login_sequence = revoked_through + 1 WHERE revoked_through > 0;
