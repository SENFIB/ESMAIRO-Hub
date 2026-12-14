CREATE TABLE IF NOT EXISTS licenses (
  id TEXT PRIMARY KEY,
  key_hash TEXT NOT NULL UNIQUE,
  customer TEXT NOT NULL DEFAULT '',
  plan TEXT NOT NULL DEFAULT 'premium' CHECK (plan = 'premium'),
  created_at INTEGER NOT NULL,
  expires_at INTEGER,
  max_devices INTEGER NOT NULL DEFAULT 1 CHECK (max_devices BETWEEN 1 AND 20),
  revoked_at INTEGER
);

CREATE TABLE IF NOT EXISTS activations (
  license_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  first_seen INTEGER NOT NULL,
  last_seen INTEGER NOT NULL,
  PRIMARY KEY (license_id, device_id),
  FOREIGN KEY (license_id) REFERENCES licenses(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_licenses_created ON licenses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activations_license ON activations(license_id);
