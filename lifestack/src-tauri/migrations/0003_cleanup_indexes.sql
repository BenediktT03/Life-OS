PRAGMA foreign_keys = ON;

-- 1) Habits deduplizieren (nach Name), dann Unique Index
DELETE FROM habits
WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM habits GROUP BY name
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_habits_name
ON habits(name);

-- 2) Finance categories deduplizieren (name+kind), dann Unique Index
DELETE FROM finance_categories
WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM finance_categories GROUP BY name, kind
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_finance_categories_name_kind
ON finance_categories(name, kind);

-- 3) Workout: max 1 session pro Tag (dedup + unique)
DELETE FROM workout_sessions
WHERE rowid NOT IN (
  SELECT MIN(rowid) FROM workout_sessions GROUP BY date
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_workout_sessions_date
ON workout_sessions(date);

