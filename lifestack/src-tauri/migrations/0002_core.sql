PRAGMA foreign_keys = ON;

-- Settings / flags
CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Daily metrics (optional quick)
CREATE TABLE IF NOT EXISTS day_metrics (
  date TEXT PRIMARY KEY, -- YYYY-MM-DD
  sleep_hours REAL,
  mood INTEGER,
  energy INTEGER,
  weight_kg REAL,
  notes TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Habits
CREATE TABLE IF NOT EXISTS habits (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  icon TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS habit_logs (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  habit_id TEXT NOT NULL,
  done INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY(habit_id) REFERENCES habits(id) ON DELETE CASCADE,
  UNIQUE(date, habit_id)
);

-- Daily Top-5 tasks (Sweetspot)
CREATE TABLE IF NOT EXISTS day_tasks (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  slot INTEGER NOT NULL, -- 1..5
  title TEXT NOT NULL DEFAULT '',
  done INTEGER NOT NULL DEFAULT 0,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(date, slot)
);

-- Fitness (simple but expandable)
CREATE TABLE IF NOT EXISTS workout_sessions (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL, -- YYYY-MM-DD
  session_type TEXT,
  duration_min INTEGER,
  rpe INTEGER,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS workout_exercises (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL,
  name TEXT NOT NULL,
  order_index INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY(session_id) REFERENCES workout_sessions(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS workout_sets (
  id TEXT PRIMARY KEY,
  exercise_id TEXT NOT NULL,
  set_index INTEGER NOT NULL,
  reps INTEGER,
  weight_kg REAL,
  seconds INTEGER,
  note TEXT,
  FOREIGN KEY(exercise_id) REFERENCES workout_exercises(id) ON DELETE CASCADE
);

-- Food (like your screenshot concept, but stored per day)
CREATE TABLE IF NOT EXISTS meals (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  meal_type TEXT NOT NULL, -- breakfast|lunch|snack|dinner
  veggies TEXT,
  protein TEXT,
  ffcs TEXT,
  accessories TEXT,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(date, meal_type)
);

-- Finance
CREATE TABLE IF NOT EXISTS finance_categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  kind TEXT NOT NULL, -- expense|income
  color TEXT
);

CREATE TABLE IF NOT EXISTS finance_transactions (
  id TEXT PRIMARY KEY,
  date TEXT NOT NULL,
  kind TEXT NOT NULL, -- expense|income
  category_id TEXT,
  amount REAL NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  FOREIGN KEY(category_id) REFERENCES finance_categories(id) ON DELETE SET NULL
);

