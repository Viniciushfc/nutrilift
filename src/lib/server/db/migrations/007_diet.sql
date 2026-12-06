CREATE TABLE diet_items (
  id        INTEGER PRIMARY KEY,
  user_id   INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  weekday   INTEGER NOT NULL CHECK (weekday BETWEEN 1 AND 7),
  type      TEXT NOT NULL CHECK (type IN ('breakfast','lunch','dinner','snack')),
  food_code TEXT NOT NULL REFERENCES foods(code),
  grams     REAL NOT NULL CHECK (grams > 0 AND grams <= 5000),
  unit      TEXT,
  qty       REAL
);
CREATE INDEX diet_items_user_day ON diet_items (user_id, weekday);

ALTER TABLE meal_items ADD COLUMN diet_item_id INTEGER REFERENCES diet_items(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX meal_items_diet ON meal_items (meal_id, diet_item_id) WHERE diet_item_id IS NOT NULL;
