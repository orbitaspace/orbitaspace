-- Run once in the D1 console, or wrangler d1 execute with this file. Idempotent.
CREATE TABLE IF NOT EXISTS push_schedule (
  id INTEGER PRIMARY KEY CHECK(id=1),
  revision INTEGER NOT NULL DEFAULT 0,
  hash TEXT NOT NULL DEFAULT '',
  job_count INTEGER NOT NULL DEFAULT 0,
  token TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL DEFAULT 0,
  cron_at INTEGER NOT NULL DEFAULT 0
);
INSERT OR IGNORE INTO push_schedule(id) VALUES(1);
CREATE TABLE IF NOT EXISTS push_devices (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth TEXT NOT NULL,
  enabled INTEGER NOT NULL DEFAULT 1,
  quiet INTEGER NOT NULL DEFAULT 0,
  quiet_start TEXT NOT NULL DEFAULT '22:00',
  quiet_end TEXT NOT NULL DEFAULT '07:00',
  timezone TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  updated_at INTEGER NOT NULL,
  last_sent INTEGER NOT NULL DEFAULT 0,
  last_error TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS push_jobs (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  fire INTEGER NOT NULL,
  due INTEGER NOT NULL,
  expires INTEGER NOT NULL,
  target TEXT,
  test INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS push_jobs_fire ON push_jobs(fire,expires);
CREATE INDEX IF NOT EXISTS push_jobs_expiry ON push_jobs(expires);
CREATE TABLE IF NOT EXISTS push_deliveries (
  device_id TEXT NOT NULL,
  job_id TEXT NOT NULL,
  state TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  lease_until INTEGER NOT NULL DEFAULT 0,
  token TEXT NOT NULL DEFAULT '',
  next_try INTEGER NOT NULL DEFAULT 0,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY(device_id,job_id)
);
CREATE INDEX IF NOT EXISTS push_deliveries_cleanup ON push_deliveries(updated_at);
