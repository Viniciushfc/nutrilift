CREATE TABLE workout_plan_items_new (
  id          INTEGER PRIMARY KEY,
  user_id     INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weekday     INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  exercise_id INTEGER NOT NULL REFERENCES exercises(id),
  sets        TEXT NOT NULL CHECK (json_valid(sets) AND json_array_length(sets) BETWEEN 1 AND 20)
);
INSERT INTO workout_plan_items_new (id, user_id, weekday, exercise_id, sets)
SELECT p.id, p.user_id, p.weekday, p.exercise_id,
       json_group_array(json_object('reps', p.reps, 'load_kg', p.load_kg))
FROM workout_plan_items p
JOIN (VALUES (1),(2),(3),(4),(5),(6),(7),(8),(9),(10),
             (11),(12),(13),(14),(15),(16),(17),(18),(19),(20)) n ON n.column1 <= p.sets
GROUP BY p.id;
DROP TABLE workout_plan_items;
ALTER TABLE workout_plan_items_new RENAME TO workout_plan_items;
CREATE INDEX workout_plan_user_day ON workout_plan_items (user_id, weekday);
