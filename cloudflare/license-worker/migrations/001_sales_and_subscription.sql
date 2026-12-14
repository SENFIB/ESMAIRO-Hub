-- Run once in the existing D1 database after the updated Worker code is ready.
ALTER TABLE licenses ADD COLUMN status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending'));

CREATE TABLE IF NOT EXISTS payment_orders (
  id TEXT PRIMARY KEY,
  license_id TEXT NOT NULL UNIQUE,
  device_id TEXT NOT NULL,
  months INTEGER NOT NULL CHECK (months IN (1, 3, 12)),
  price_usdt REAL NOT NULL,
  access_token_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'creating',
  payment_url TEXT,
  provider_invoice_id TEXT,
  provider_payment_id TEXT,
  created_at INTEGER NOT NULL,
  paid_at INTEGER,
  FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS purchase_requests (
  email_hash TEXT PRIMARY KEY,
  last_sent_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS feedback_limits (
  email_hash TEXT PRIMARY KEY,
  last_sent_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS checkout_limits (
  ip_hash TEXT PRIMARY KEY,
  last_created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_payment_orders_status ON payment_orders(status, created_at DESC);
