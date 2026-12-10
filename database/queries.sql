-- =============================================================
--  KAINWISE — reference queries the API runs (for docs / manuscript)
-- =============================================================
USE kainwise;

-- Current price of every ingredient
SELECT i.id, i.name, i.default_unit, p.price, p.unit, p.source, p.location, p.updated_at
FROM ingredients i
LEFT JOIN v_current_prices p ON p.ingredient_id = i.id
ORDER BY i.name;

-- Update a price (admin) = insert a new history row
INSERT INTO ingredient_prices (ingredient_id, price, unit, source, location, updated_by)
VALUES (1, 395.00, 'kg', 'DA Bantay Presyo', 'Naga City Public Market', 1);

-- Recipe with its ingredients and current prices
SELECT r.name AS recipe, i.name AS ingredient, ri.quantity, ri.unit,
       p.price, p.unit AS price_unit
FROM recipes r
JOIN recipe_ingredients ri ON ri.recipe_id = r.id
JOIN ingredients i         ON i.id = ri.ingredient_id
LEFT JOIN v_current_prices p ON p.ingredient_id = i.id
WHERE r.id = 1;

-- Verified merchants in a barangay with their available menu
SELECT m.name AS merchant, m.barangay, mi.name AS dish, mi.price
FROM merchants m
JOIN menu_items mi ON mi.merchant_id = m.id
WHERE m.status = 'verified' AND mi.is_available = 1 AND m.barangay = 'Dinaga'
ORDER BY mi.price;

-- "Buy" candidates within a budget
SELECT mi.*, m.name AS merchant_name, m.barangay
FROM menu_items mi
JOIN merchants m ON m.id = mi.merchant_id
WHERE m.status = 'verified' AND mi.is_available = 1 AND mi.price <= 100
ORDER BY mi.price ASC;

-- Pantry match % per recipe for user 2
SELECT r.id, r.name,
       COUNT(ri.ingredient_id)                       AS total_ing,
       SUM(pa.ingredient_id IS NOT NULL)             AS have_ing,
       ROUND(SUM(pa.ingredient_id IS NOT NULL) / COUNT(ri.ingredient_id) * 100) AS match_pct
FROM recipes r
JOIN recipe_ingredients ri ON ri.recipe_id = r.id AND ri.is_optional = 0
LEFT JOIN pantry pa ON pa.ingredient_id = ri.ingredient_id AND pa.user_id = 2
GROUP BY r.id, r.name
ORDER BY match_pct DESC;

-- Merchant verification (admin)
UPDATE merchants SET status = 'verified' WHERE id = 3;

-- Activity log (latest 50 admin/merchant actions)
SELECT a.created_at, u.name AS actor, a.actor_role, a.action, a.entity_type, a.entity_id, a.details
FROM activity_log a
LEFT JOIN users u ON u.id = a.actor_id
ORDER BY a.created_at DESC
LIMIT 50;

-- Open feedback
SELECT f.*, u.email FROM feedback f LEFT JOIN users u ON u.id = f.user_id
WHERE f.status IN ('open','in_review') ORDER BY f.created_at;
