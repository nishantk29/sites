-- The library's index: one row per manual. Links only, no files. Two indexes, so a new row costs three row writes
-- against D1's free 100,000 a day.
-- device: the kind of device inside the type (src/lib/kinds.js), NULL until sorted. A database made before this column
-- gets it once with ALTER TABLE docs ADD COLUMN device TEXT.
CREATE TABLE IF NOT EXISTS docs (
  id TEXT PRIMARY KEY,
  brand TEXT NOT NULL,
  brand_slug TEXT NOT NULL,
  model TEXT NOT NULL,
  model_key TEXT NOT NULL,
  type TEXT NOT NULL,
  kind TEXT NOT NULL,
  title TEXT NOT NULL,
  source TEXT NOT NULL,
  url TEXT NOT NULL,
  device TEXT
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS docs_model ON docs (model_key);
CREATE INDEX IF NOT EXISTS docs_url ON docs (url);
-- Counts per brand for the home page, rewritten by the loading job after each batch (db/stats.sql).
CREATE TABLE IF NOT EXISTS brand_stats (brand TEXT NOT NULL, brand_slug TEXT PRIMARY KEY, n INTEGER NOT NULL) WITHOUT ROWID;
-- Counts per device type and brand, for the directory's type pages (same job, db/stats.sql).
CREATE TABLE IF NOT EXISTS type_stats (type TEXT NOT NULL, brand_slug TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (type, brand_slug)) WITHOUT ROWID;
-- Counts per type, kind of device and brand, for the group and kind pages (same job, db/stats.sql).
CREATE TABLE IF NOT EXISTS device_stats (type TEXT NOT NULL, device TEXT NOT NULL, brand_slug TEXT NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (type, device, brand_slug)) WITHOUT ROWID;
