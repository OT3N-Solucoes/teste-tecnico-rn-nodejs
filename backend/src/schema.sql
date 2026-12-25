CREATE TABLE IF NOT EXISTS drivers (
  id            INTEGER PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS refresh_tokens (
  id         INTEGER PRIMARY KEY,
  driver_id  INTEGER NOT NULL REFERENCES drivers(id),
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL,
  used_at    TEXT
);

CREATE TABLE IF NOT EXISTS customers (
  id       INTEGER PRIMARY KEY,
  name     TEXT NOT NULL,
  phone    TEXT NOT NULL,
  address  TEXT NOT NULL,
  district TEXT NOT NULL
);

-- Datas são sempre gravadas em UTC, no formato ISO 8601 (2026-01-31T18:00:00.000Z).
CREATE TABLE IF NOT EXISTS deliveries (
  id             INTEGER PRIMARY KEY,
  code           TEXT NOT NULL UNIQUE,
  customer_id    INTEGER NOT NULL REFERENCES customers(id),
  driver_id      INTEGER REFERENCES drivers(id),
  status         TEXT NOT NULL CHECK (status IN ('available', 'accepted', 'in_transit', 'delivered')),
  fee_cents      INTEGER NOT NULL,
  scheduled_for  TEXT NOT NULL,
  accepted_at    TEXT,
  delivered_at   TEXT,
  recipient_name TEXT
);

CREATE TABLE IF NOT EXISTS delivery_items (
  id          INTEGER PRIMARY KEY,
  delivery_id INTEGER NOT NULL REFERENCES deliveries(id),
  description TEXT NOT NULL,
  quantity    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS delivery_events (
  id          INTEGER PRIMARY KEY,
  delivery_id INTEGER NOT NULL REFERENCES deliveries(id),
  driver_id   INTEGER REFERENCES drivers(id),
  type        TEXT NOT NULL,
  created_at  TEXT NOT NULL
);
