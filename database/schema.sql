-- =============================================================
--  KAINWISE — MySQL 8.0+ schema
--  Run:  mysql -u root -p < database/schema.sql
-- =============================================================

CREATE DATABASE IF NOT EXISTS kainwise
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE kainwise;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS activity_log, feedback, pantry, favorites, menu_items,
  merchants, recipe_ingredients, recipes, ingredient_prices, ingredients, users;
SET FOREIGN_KEY_CHECKS = 1;

-- -------------------------------------------------------------
-- 1. USERS  (role: user / merchant / admin)
-- -------------------------------------------------------------
CREATE TABLE users (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name           VARCHAR(100)  NOT NULL,
  email          VARCHAR(150)  NOT NULL,
  password_hash  VARCHAR(255)  NOT NULL,
  role           ENUM('user','merchant','admin') NOT NULL DEFAULT 'user',
  is_active      TINYINT(1)    NOT NULL DEFAULT 1,
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 2. INGREDIENTS
--    default_unit is the unit prices are quoted in (e.g. kg, pc)
-- -------------------------------------------------------------
CREATE TABLE ingredients (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  category      VARCHAR(50)  NULL,
  default_unit  ENUM('g','kg','ml','l','tsp','tbsp','cup','pc','pack','bundle','can','clove') NOT NULL,
  allergens     JSON         NULL,          -- e.g. ["fish"]; recipe allergens are computed from these
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_ingredients_name (name)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 3. INGREDIENT PRICES  (price history; latest row = current price)
-- -------------------------------------------------------------
CREATE TABLE ingredient_prices (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ingredient_id  INT UNSIGNED  NOT NULL,
  price          DECIMAL(10,2) NOT NULL,
  unit           ENUM('g','kg','ml','l','tsp','tbsp','cup','pc','pack','bundle','can','clove') NOT NULL,
  source         VARCHAR(100)  NOT NULL DEFAULT 'manual',   -- e.g. 'DA Bantay Presyo', 'Naga City Market', 'admin'
  location       VARCHAR(100)  NULL,                        -- e.g. 'Naga City Public Market'
  updated_by     INT UNSIGNED  NULL,
  updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_price_nonneg CHECK (price >= 0),
  CONSTRAINT fk_prices_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE,
  CONSTRAINT fk_prices_user       FOREIGN KEY (updated_by)    REFERENCES users(id)       ON DELETE SET NULL,
  KEY idx_prices_latest (ingredient_id, updated_at)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 4. RECIPES
-- -------------------------------------------------------------
CREATE TABLE recipes (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(150) NOT NULL,
  description     TEXT         NULL,
  category        VARCHAR(50)  NULL,          -- ulam, soup, merienda, ...
  servings        INT UNSIGNED NOT NULL DEFAULT 1,
  prep_time_min   INT UNSIGNED NULL,
  cook_time_min   INT UNSIGNED NULL,
  instructions    TEXT         NULL,          -- newline-separated steps
  image_url       VARCHAR(500) NULL,
  difficulty      VARCHAR(20)  NULL,          -- e.g. easy / medium / hard
  tags            JSON         NULL,          -- e.g. ["no-pork","high-protein"]
  meal_types      JSON         NULL,          -- e.g. ["lunch","dinner"]
  nutrition       JSON         NULL,          -- per serving: {calories, protein, carbs, fat, fiber}
  created_by      INT UNSIGNED NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_recipes_servings CHECK (servings > 0),
  CONSTRAINT fk_recipes_user FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,
  KEY idx_recipes_category (category)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 5. RECIPE INGREDIENTS  (junction)
-- -------------------------------------------------------------
CREATE TABLE recipe_ingredients (
  recipe_id      INT UNSIGNED  NOT NULL,
  ingredient_id  INT UNSIGNED  NOT NULL,
  quantity       DECIMAL(10,3) NOT NULL,
  unit           ENUM('g','kg','ml','l','tsp','tbsp','cup','pc','pack','bundle','can','clove') NOT NULL,
  is_optional    TINYINT(1)    NOT NULL DEFAULT 0,
  PRIMARY KEY (recipe_id, ingredient_id),
  CONSTRAINT chk_ri_qty CHECK (quantity > 0),
  CONSTRAINT fk_ri_recipe     FOREIGN KEY (recipe_id)     REFERENCES recipes(id)     ON DELETE CASCADE,
  CONSTRAINT fk_ri_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE RESTRICT
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 6. MERCHANTS  (status: pending / verified / suspended)
-- -------------------------------------------------------------
CREATE TABLE merchants (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  owner_id     INT UNSIGNED NULL,
  name         VARCHAR(150) NOT NULL,
  description  TEXT         NULL,
  area         VARCHAR(100) NULL,           -- e.g. 'Naga City'
  barangay     VARCHAR(100) NULL,           -- e.g. 'Dinaga'
  address      VARCHAR(255) NULL,
  contact      VARCHAR(50)  NULL,
  hours        VARCHAR(120) NULL,           -- e.g. '6:00 AM - 8:00 PM'
  latitude     DECIMAL(10,7) NULL,
  longitude    DECIMAL(10,7) NULL,
  status       ENUM('pending','verified','suspended') NOT NULL DEFAULT 'pending',
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_merchants_owner FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL,
  KEY idx_merchants_status (status),
  KEY idx_merchants_area (area, barangay)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 7. MENU ITEMS  (recipe_id links a dish to a recipe for /compare)
-- -------------------------------------------------------------
CREATE TABLE menu_items (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  merchant_id   INT UNSIGNED  NOT NULL,
  recipe_id     INT UNSIGNED  NULL,
  name          VARCHAR(150)  NOT NULL,
  description   TEXT          NULL,
  price         DECIMAL(10,2) NOT NULL,
  servings      INT UNSIGNED  NOT NULL DEFAULT 1,
  is_available  TINYINT(1)    NOT NULL DEFAULT 1,
  is_limited    TINYINT(1)    NOT NULL DEFAULT 0,
  image_url     VARCHAR(500)  NULL,
  allergens     JSON          NULL,          -- NULL = not declared yet, [] = declared: no allergens
  tags          JSON          NULL,
  meal_types    JSON          NULL,
  nutrition     JSON          NULL,
  created_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_menu_price    CHECK (price >= 0),
  CONSTRAINT chk_menu_servings CHECK (servings > 0),
  CONSTRAINT fk_menu_merchant FOREIGN KEY (merchant_id) REFERENCES merchants(id) ON DELETE CASCADE,
  CONSTRAINT fk_menu_recipe   FOREIGN KEY (recipe_id)   REFERENCES recipes(id)   ON DELETE SET NULL,
  KEY idx_menu_merchant (merchant_id),
  KEY idx_menu_price (price)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 8. FAVORITES  (a recipe OR a menu item)
-- -------------------------------------------------------------
CREATE TABLE favorites (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL,
  recipe_id     INT UNSIGNED NULL,
  menu_item_id  INT UNSIGNED NULL,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_fav_one_target CHECK (
    (recipe_id IS NOT NULL AND menu_item_id IS NULL) OR
    (recipe_id IS NULL AND menu_item_id IS NOT NULL)
  ),
  CONSTRAINT fk_fav_user   FOREIGN KEY (user_id)      REFERENCES users(id)      ON DELETE CASCADE,
  CONSTRAINT fk_fav_recipe FOREIGN KEY (recipe_id)    REFERENCES recipes(id)    ON DELETE CASCADE,
  CONSTRAINT fk_fav_menu   FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE,
  UNIQUE KEY uq_fav_recipe (user_id, recipe_id),
  UNIQUE KEY uq_fav_menu   (user_id, menu_item_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 9. PANTRY  (what a user already has at home)
-- -------------------------------------------------------------
CREATE TABLE pantry (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id        INT UNSIGNED  NOT NULL,
  ingredient_id  INT UNSIGNED  NOT NULL,
  quantity       DECIMAL(10,3) NULL,          -- NULL = "have some, amount unknown"
  unit           ENUM('g','kg','ml','l','tsp','tbsp','cup','pc','pack','bundle','can','clove') NULL,
  updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_pantry_qty CHECK (quantity IS NULL OR quantity >= 0),
  CONSTRAINT fk_pantry_user       FOREIGN KEY (user_id)       REFERENCES users(id)       ON DELETE CASCADE,
  CONSTRAINT fk_pantry_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients(id) ON DELETE CASCADE,
  UNIQUE KEY uq_pantry_item (user_id, ingredient_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 10. FEEDBACK
-- -------------------------------------------------------------
CREATE TABLE feedback (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NULL,
  type            ENUM('bug','suggestion','price_report','merchant_report','other') NOT NULL DEFAULT 'other',
  subject         VARCHAR(150) NOT NULL,
  message         TEXT         NOT NULL,
  rating          TINYINT UNSIGNED NULL,
  target_type     ENUM('recipe','menu','ingredient') NULL,  -- what is being reviewed
  target_id       INT UNSIGNED NULL,
  status          ENUM('open','in_review','resolved','dismissed') NOT NULL DEFAULT 'open',
  admin_response  TEXT         NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_feedback_rating CHECK (rating IS NULL OR rating BETWEEN 1 AND 5),
  CONSTRAINT fk_feedback_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT chk_feedback_target CHECK ((target_type IS NULL) = (target_id IS NULL)),
  KEY idx_feedback_status (status),
  KEY idx_feedback_target (target_type, target_id)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- 11. ACTIVITY LOG  (FR 15 — admin & merchant actions)
-- -------------------------------------------------------------
CREATE TABLE activity_log (
  id           BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_id     INT UNSIGNED NULL,
  actor_role   ENUM('user','merchant','admin') NOT NULL,
  action       VARCHAR(60)  NOT NULL,         -- e.g. 'RECIPE_CREATE', 'MERCHANT_STATUS_UPDATE'
  entity_type  VARCHAR(40)  NOT NULL,         -- e.g. 'recipe', 'merchant', 'menu_item'
  entity_id    INT UNSIGNED NULL,
  details      JSON         NULL,
  ip_address   VARCHAR(45)  NULL,
  created_at   DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_activity_user FOREIGN KEY (actor_id) REFERENCES users(id) ON DELETE SET NULL,
  KEY idx_activity_actor (actor_id),
  KEY idx_activity_entity (entity_type, entity_id),
  KEY idx_activity_created (created_at)
) ENGINE=InnoDB;

-- -------------------------------------------------------------
-- Helper view: current (latest) price per ingredient
-- -------------------------------------------------------------
CREATE OR REPLACE VIEW v_current_prices AS
SELECT p.*
FROM ingredient_prices p
JOIN (
  SELECT ingredient_id, MAX(id) AS max_id
  FROM ingredient_prices
  GROUP BY ingredient_id
) latest ON latest.max_id = p.id;
