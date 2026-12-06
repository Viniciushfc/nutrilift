CREATE TABLE food_units (
  food_code TEXT NOT NULL REFERENCES foods(code) ON DELETE CASCADE,
  unit      TEXT NOT NULL,
  plural    TEXT NOT NULL,
  grams     REAL NOT NULL CHECK (grams > 0),
  position  INTEGER NOT NULL,
  PRIMARY KEY (food_code, unit)
);

ALTER TABLE meal_items ADD COLUMN unit TEXT;
ALTER TABLE meal_items ADD COLUMN qty REAL;
