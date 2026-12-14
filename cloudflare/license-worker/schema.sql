CREATE TABLE IF NOT EXISTS licenses (
  id TEXT PRIMARY KEY,
  key_hash TEXT NOT NULL UNIQUE,
  customer TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT 'premium' CHECK (plan = 'premium'),
  created_at INTEGER NOT NULL,
  expires_at INTEGER,
  max_devices INTEGER NOT NULL DEFAULT 1 CHECK (max_devices BETWEEN 1 AND 20),
  revoked_at INTEGER,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'pending'))
);

CREATE TABLE IF NOT EXISTS activations (
  license_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  PRIMARY KEY (license_id, device_id),
  FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE CASCADE
);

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

CREATE INDEX IF NOT EXISTS idx_licenses_created ON licenses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activations_license ON activations(license_id);
CREATE INDEX IF NOT EXISTS idx_payment_orders_status ON payment_orders(status, created_at DESC);
