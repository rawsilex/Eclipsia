CREATE TABLE IF NOT EXISTS configs (
  id              TEXT PRIMARY KEY NOT NULL,
  label           TEXT,
  mode            TEXT NOT NULL DEFAULT 'include' CHECK (mode IN ('include', 'exclude')),
  scraper_ids     TEXT NOT NULL,
  pinned_order    TEXT NOT NULL DEFAULT '[]',
  auto_hide_ios   INTEGER NOT NULL DEFAULT 0 CHECK (auto_hide_ios IN (0, 1)),
  auto_hide_bdix  INTEGER NOT NULL DEFAULT 1 CHECK (auto_hide_bdix IN (0, 1)),
  edit_token_hash TEXT NOT NULL,
  created_at      INTEGER NOT NULL,
  updated_at      INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_configs_updated_at ON configs (updated_at DESC);
