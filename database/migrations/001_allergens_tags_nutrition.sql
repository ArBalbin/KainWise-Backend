-- =============================================================
--  Migration 001 — allergens, tags, meal types, nutrition, difficulty, isLimited
--  For a database that ALREADY has schema.sql + seed.sql applied.
--  Run ONCE in MySQL Workbench. (Fresh installs: just use the new schema.sql + seed.sql.)
-- =============================================================
USE kainwise;

ALTER TABLE ingredients
  ADD COLUMN allergens JSON NULL AFTER default_unit;

ALTER TABLE recipes
  ADD COLUMN difficulty VARCHAR(20) NULL AFTER image_url,
  ADD COLUMN tags       JSON        NULL AFTER difficulty,
  ADD COLUMN meal_types JSON        NULL AFTER tags,
  ADD COLUMN nutrition  JSON        NULL AFTER meal_types;

ALTER TABLE menu_items
  ADD COLUMN is_limited TINYINT(1) NOT NULL DEFAULT 0 AFTER is_available,
  ADD COLUMN allergens  JSON       NULL AFTER image_url,   -- NULL = not declared, [] = none
  ADD COLUMN tags       JSON       NULL AFTER allergens,
  ADD COLUMN meal_types JSON       NULL AFTER tags,
  ADD COLUMN nutrition  JSON       NULL AFTER meal_types;

-- ---------- sample values for the seeded rows ----------
SET SQL_SAFE_UPDATES = 0;

UPDATE ingredients SET allergens = '["fish"]' WHERE name = 'Bangus';
UPDATE ingredients SET allergens = '["egg"]' WHERE name = 'Egg';
UPDATE ingredients SET allergens = '["soy", "gluten"]' WHERE name = 'Soy Sauce';
UPDATE ingredients SET allergens = '["fish"]' WHERE name = 'Fish Sauce';

UPDATE recipes SET difficulty = 'easy', tags = '["high-protein"]', meal_types = '["lunch", "dinner"]', nutrition = '{"calories": 520, "protein": 28, "carbs": 4, "fat": 43, "fiber": 0}' WHERE name = 'Pork Adobo';
UPDATE recipes SET difficulty = 'easy', tags = '["no-pork", "high-protein", "low-calorie"]', meal_types = '["lunch", "dinner"]', nutrition = '{"calories": 260, "protein": 30, "carbs": 8, "fat": 12, "fiber": 2}' WHERE name = 'Chicken Tinola';
UPDATE recipes SET difficulty = 'medium', tags = '[]', meal_types = '["lunch", "dinner"]', nutrition = '{"calories": 380, "protein": 22, "carbs": 10, "fat": 28, "fiber": 3}' WHERE name = 'Pork Sinigang';
UPDATE recipes SET difficulty = 'easy', tags = '["no-pork", "pescatarian", "high-protein"]', meal_types = '["lunch", "dinner"]', nutrition = '{"calories": 240, "protein": 14, "carbs": 38, "fat": 4, "fiber": 9}' WHERE name = 'Ginisang Monggo';
UPDATE recipes SET difficulty = 'easy', tags = '["no-pork", "pescatarian"]', meal_types = '["lunch", "dinner"]', nutrition = '{"calories": 210, "protein": 4, "carbs": 18, "fat": 15, "fiber": 4}' WHERE name = 'Ginataang Kalabasa';
UPDATE recipes SET difficulty = 'easy', tags = '["no-pork", "pescatarian", "high-protein"]', meal_types = '["breakfast"]', nutrition = '{"calories": 650, "protein": 38, "carbs": 60, "fat": 28, "fiber": 1}' WHERE name = 'Fried Bangus with Egg and Rice';

UPDATE menu_items SET is_limited = 0, allergens = '["soy", "gluten"]', tags = '["high-protein"]', meal_types = '["lunch", "dinner"]' WHERE name = 'Pork Adobo (1 order)';
UPDATE menu_items SET is_limited = 0, allergens = '["fish"]', tags = '["no-pork", "pescatarian"]', meal_types = '["lunch", "dinner"]' WHERE name = 'Ginisang Monggo';
UPDATE menu_items SET is_limited = 0, allergens = '[]', tags = '["vegan", "vegetarian", "no-pork"]', meal_types = '["breakfast", "lunch", "dinner"]' WHERE name = 'Plain Rice';
UPDATE menu_items SET is_limited = 0, allergens = '["fish"]', tags = '["no-pork", "pescatarian"]', meal_types = '["lunch", "dinner"]' WHERE name = 'Ginataang Kalabasa';
UPDATE menu_items SET is_limited = 1, allergens = '["fish"]', meal_types = '["lunch", "dinner"]' WHERE name = 'Pork Sinigang (good for 2)';
UPDATE menu_items SET is_limited = 0, allergens = '["fish"]', tags = '["no-pork", "high-protein"]', meal_types = '["lunch", "dinner"]', nutrition = '{"calories": 300, "protein": 32, "carbs": 9, "fat": 14, "fiber": 2}' WHERE name = 'Chicken Tinola';
UPDATE menu_items SET is_limited = 0, allergens = '["fish", "egg"]', tags = '["no-pork", "pescatarian"]', meal_types = '["breakfast"]' WHERE name = 'Bangsilog';
UPDATE menu_items SET is_limited = 0, meal_types = '["breakfast"]' WHERE name = 'Tapsilog';
SET SQL_SAFE_UPDATES = 1;

SELECT name, allergens FROM ingredients WHERE allergens IS NOT NULL;
SELECT name, is_limited, allergens, tags, meal_types FROM menu_items;
