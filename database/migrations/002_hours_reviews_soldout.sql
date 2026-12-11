-- =============================================================
--  Migration 002 — merchant hours, feedback targets (reviews), sold-out sample
--  Run ONCE after 001, on a database that already has data.
-- =============================================================
USE kainwise;

ALTER TABLE merchants
  ADD COLUMN hours VARCHAR(120) NULL AFTER contact;       -- e.g. '6:00 AM - 8:00 PM'

ALTER TABLE feedback
  ADD COLUMN target_type ENUM('recipe','menu','ingredient') NULL AFTER rating,
  ADD COLUMN target_id   INT UNSIGNED NULL AFTER target_type,
  ADD CONSTRAINT chk_feedback_target CHECK ((target_type IS NULL) = (target_id IS NULL)),
  ADD KEY idx_feedback_target (target_type, target_id);

-- ---------- sample data ----------
SET SQL_SAFE_UPDATES = 0;

UPDATE merchants SET hours = '6:00 AM - 8:00 PM' WHERE name = 'Lola Nena''s Carinderia';
UPDATE merchants SET hours = '10:00 AM - 9:00 PM' WHERE name = 'Bicol Express Eatery';
UPDATE merchants SET hours = '6:00 AM - 2:00 PM' WHERE name = 'Silog Hub NCF';
UPDATE menu_items SET is_available = 0 WHERE name = 'Tapsilog';   -- sold-out example

INSERT INTO feedback (user_id, type, subject, message, rating, target_type, target_id)
  SELECT (SELECT id FROM users WHERE email = 'juan@kainwise.test'), 'other', 'Sulit!', 'Malambot ang karne at tama ang alat. Babalik ako.', 5, 'menu', id FROM menu_items WHERE name = 'Pork Adobo (1 order)';
INSERT INTO feedback (user_id, type, subject, message, rating, target_type, target_id)
  SELECT (SELECT id FROM users WHERE email = 'juan@kainwise.test'), 'other', 'Masarap at mura', 'Busog na sa ₱45, kulang lang ng konting asin.', 4, 'menu', id FROM menu_items WHERE name = 'Ginisang Monggo';
INSERT INTO feedback (user_id, type, subject, message, rating, target_type, target_id)
  SELECT NULL, 'other', 'Okay lang', 'Medyo matabang ang sabaw pero malaki ang serving.', 3, 'menu', id FROM menu_items WHERE name = 'Chicken Tinola';
INSERT INTO feedback (user_id, type, subject, message, rating, target_type, target_id)
  SELECT (SELECT id FROM users WHERE email = 'juan@kainwise.test'), 'other', 'Paborito ko', 'Tamang anghang, creamy ang gata.', 5, 'menu', id FROM menu_items WHERE name = 'Ginataang Kalabasa';
SET SQL_SAFE_UPDATES = 1;

SELECT name, hours FROM merchants;
SELECT f.id, f.rating, f.target_type, f.target_id, mi.name FROM feedback f JOIN menu_items mi ON mi.id = f.target_id WHERE f.target_type = 'menu';
