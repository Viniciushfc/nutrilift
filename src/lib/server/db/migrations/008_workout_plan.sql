CREATE TABLE workout_plan_items (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weekday     INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  exercise_id INTEGER NOT NULL REFERENCES exercises(id),
  sets        INTEGER NOT NULL CHECK (sets BETWEEN 1 AND 20),
  reps        INTEGER NOT NULL CHECK (reps BETWEEN 1 AND 1000),
  load_kg     REAL NOT NULL DEFAULT 0 CHECK (load_kg BETWEEN 0 AND 1000)
);
CREATE INDEX workout_plan_user_day ON workout_plan_items (user_id, weekday);

ALTER TABLE workout_sets ADD COLUMN plan_item_id INTEGER REFERENCES workout_plan_items(id) ON DELETE SET NULL;
CREATE INDEX workout_sets_plan ON workout_sets (plan_item_id) WHERE plan_item_id IS NOT NULL;
