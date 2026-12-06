CREATE TABLE users (
  id            INTEGER PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE sessions (
  id         TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);

CREATE TABLE profiles (
  user_id        INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name           TEXT NOT NULL,
  sex            TEXT NOT NULL CHECK (sex IN ('M','F')),
  birth_date     TEXT NOT NULL,
  height_cm      REAL NOT NULL CHECK (height_cm BETWEEN 100 AND 250),
  activity_level TEXT NOT NULL CHECK (activity_level IN ('sedentary','light','moderate','active','very_active')),
  goal           TEXT NOT NULL CHECK (goal IN ('lose','maintain','gain')),
  timezone       TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  kcal_override  INTEGER
);

CREATE TABLE weight_logs (
  id        INTEGER PRIMARY KEY,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date      TEXT NOT NULL,
  weight_kg REAL NOT NULL CHECK (weight_kg BETWEEN 25 AND 400),
  UNIQUE (user_id, date)
);

CREATE TABLE foods (
  code       TEXT PRIMARY KEY,
  name       TEXT NOT NULL,
  search_name TEXT NOT NULL,
  food_group TEXT NOT NULL,
  kcal       REAL, protein_g REAL, carbs_g REAL, fat_g REAL,
  sat_fat_g  REAL, fiber_g REAL, sodium_mg REAL,
  micros     TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX foods_search ON foods(search_name);

CREATE TABLE meals (
  id      INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date    TEXT NOT NULL,
  type    TEXT NOT NULL CHECK (type IN ('breakfast','lunch','dinner','snack')),
  UNIQUE (user_id, date, type)
);

CREATE TABLE meal_items (
  id        INTEGER PRIMARY KEY,
  meal_id   INTEGER NOT NULL REFERENCES meals(id) ON DELETE CASCADE,
  food_code TEXT NOT NULL REFERENCES foods(code),
  grams     REAL NOT NULL CHECK (grams > 0 AND grams <= 5000)
);

CREATE TABLE exercises (
  id           INTEGER PRIMARY KEY,
  name         TEXT NOT NULL UNIQUE,
  muscle_group TEXT NOT NULL
);

CREATE TABLE workouts (
  id      INTEGER PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date    TEXT NOT NULL,
  notes   TEXT
);

CREATE TABLE workout_sets (
  id          INTEGER PRIMARY KEY,
  workout_id  INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
  exercise_id INTEGER NOT NULL REFERENCES exercises(id),
  set_number  INTEGER NOT NULL,
  reps        INTEGER NOT NULL CHECK (reps > 0),
  load_kg     REAL NOT NULL DEFAULT 0 CHECK (load_kg >= 0)
);

CREATE TABLE ai_messages (
  id         INTEGER PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role       TEXT NOT NULL CHECK (role IN ('user','assistant')),
  content    TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

