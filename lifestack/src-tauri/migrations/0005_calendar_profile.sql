PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS calendar_items (
  id TEXT PRIMARY KEY,
  type TEXT NOT NULL,              -- task | appointment | reminder | workout | meal | finance | routine | custom
  title TEXT NOT NULL,
  date TEXT NOT NULL,              -- YYYY-MM-DD (lokal)
  start_dt TEXT,                   -- YYYY-MM-DDTHH:mm (lokal)
  end_dt TEXT,                     -- YYYY-MM-DDTHH:mm (lokal)
  all_day INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'planned', -- planned | done | skipped
  priority INTEGER,                -- optional
  note TEXT,
  module_ref_type TEXT,            -- optional (workout_session, recipe, transaction, ...)
  module_ref_id TEXT,              -- optional
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_calendar_items_date
ON calendar_items(date);

CREATE INDEX IF NOT EXISTS idx_calendar_items_type_date
ON calendar_items(type, date);

CREATE INDEX IF NOT EXISTS idx_calendar_items_status_date
ON calendar_items(status, date);

CREATE TABLE IF NOT EXISTS profile (
  id TEXT PRIMARY KEY,             -- 'me'
  name TEXT,
  birthdate TEXT,                  -- YYYY-MM-DD
  height_cm REAL,
  default_weight_kg REAL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT
);

INSERT OR IGNORE INTO profile (id) VALUES ('me');
