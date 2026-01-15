PRAGMA foreign_keys = ON;

-- 1) Meals: optionale Makros pro Mahlzeit
ALTER TABLE meals ADD COLUMN kcal INTEGER;
ALTER TABLE meals ADD COLUMN protein_g REAL;
ALTER TABLE meals ADD COLUMN carbs_g REAL;
ALTER TABLE meals ADD COLUMN fat_g REAL;
ALTER TABLE meals ADD COLUMN fiber_g REAL;

-- 2) Rezepte speichern (minimal, aber nützlich)
CREATE TABLE IF NOT EXISTS recipes (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  meal_type TEXT, -- breakfast|lunch|snack|dinner (optional)
  veggies TEXT,
  protein TEXT,
  ffcs TEXT,
  accessories TEXT,
  kcal INTEGER,
  protein_g REAL,
  carbs_g REAL,
  fat_g REAL,
  fiber_g REAL,
  instructions TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_recipes_name
ON recipes(name);

-- 3) Indizes für Speed (später wichtig für Charts)
CREATE INDEX IF NOT EXISTS idx_habit_logs_date ON habit_logs(date);
CREATE INDEX IF NOT EXISTS idx_day_tasks_date ON day_tasks(date);
CREATE INDEX IF NOT EXISTS idx_meals_date ON meals(date);
CREATE INDEX IF NOT EXISTS idx_finance_transactions_date ON finance_transactions(date);
CREATE INDEX IF NOT EXISTS idx_workout_exercises_session ON workout_exercises(session_id);
CREATE INDEX IF NOT EXISTS idx_workout_sets_exercise ON workout_sets(exercise_id);

