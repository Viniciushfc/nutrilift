CREATE TABLE profiles_new (
  user_id          INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  sex              TEXT NOT NULL CHECK (sex IN ('M','F')),
  birth_date       TEXT NOT NULL,
  height_cm        REAL NOT NULL CHECK (height_cm BETWEEN 100 AND 250),
  daily_activity   TEXT NOT NULL CHECK (daily_activity IN ('sitting','standing','manual')),
  activities       TEXT NOT NULL DEFAULT '[]'
                   CHECK (json_valid(activities) AND json_array_length(activities) <= 10),
  goal             TEXT NOT NULL CHECK (goal IN ('lose','maintain','gain','recomp','performance')),
  goal_pace        TEXT NOT NULL DEFAULT 'moderate' CHECK (goal_pace IN ('slow','moderate','fast')),
  target_weight_kg REAL CHECK (target_weight_kg BETWEEN 25 AND 400),
  timezone         TEXT NOT NULL DEFAULT 'America/Sao_Paulo',
  kcal_override    INTEGER
);

INSERT INTO profiles_new (user_id, name, sex, birth_date, height_cm, daily_activity, activities,
                          goal, timezone, kcal_override)
SELECT user_id, name, sex, birth_date, height_cm,
       CASE activity_level WHEN 'active' THEN 'standing' WHEN 'very_active' THEN 'manual' ELSE 'sitting' END,
       CASE activity_level
         WHEN 'light'       THEN '[{"modality":"other","per_week":2,"minutes":45,"intensity":"moderate"}]'
         WHEN 'moderate'    THEN '[{"modality":"other","per_week":4,"minutes":60,"intensity":"moderate"}]'
         WHEN 'active'      THEN '[{"modality":"other","per_week":6,"minutes":60,"intensity":"moderate"}]'
         WHEN 'very_active' THEN '[{"modality":"other","per_week":6,"minutes":60,"intensity":"vigorous"}]'
         ELSE '[]'
       END,
       goal, timezone, kcal_override
FROM profiles;

DROP TABLE profiles;
ALTER TABLE profiles_new RENAME TO profiles;
