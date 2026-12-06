CREATE TABLE exercises_new (
  id           INTEGER PRIMARY KEY,
  user_id      INTEGER REFERENCES users(id) ON DELETE CASCADE,
  name         TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 60),
  muscle_group TEXT NOT NULL
);
INSERT INTO exercises_new (id, user_id, name, muscle_group) SELECT id, NULL, name, muscle_group FROM exercises;
DROP TABLE exercises;
ALTER TABLE exercises_new RENAME TO exercises;
CREATE UNIQUE INDEX exercises_owner_name ON exercises (COALESCE(user_id, 0), name COLLATE NOCASE);
