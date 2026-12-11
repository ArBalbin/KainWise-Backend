-- =============================================================
--  KAINWISE — seed data (run AFTER schema.sql)
--  Inserts sample data into the empty tables.
--  Logins: admin@kainwise.test / Admin@12345
--          nena@ / jun@ / mae@kainwise.test / Merchant@123
--          juan@kainwise.test / User@1234
-- =============================================================
USE kainwise;
SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- users
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at`) VALUES (1,'KAINWISE Admin','admin@kainwise.test','$2b$10$eQ62N8.PGik5n3IQiq96u.HFGhYA6Pr6DeZMUYhz1EaKLv3Oly0im','admin',1,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at`) VALUES (2,'Nena Reyes','nena@kainwise.test','$2b$10$5qwnaQdDCuBVB47tnmQUG.elb67jnx9F8.hoI1hh3oPZJnGDFK9Pe','merchant',1,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at`) VALUES (3,'Jun Dela Cruz','jun@kainwise.test','$2b$10$5qwnaQdDCuBVB47tnmQUG.elb67jnx9F8.hoI1hh3oPZJnGDFK9Pe','merchant',1,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at`) VALUES (4,'Mae Santos','mae@kainwise.test','$2b$10$5qwnaQdDCuBVB47tnmQUG.elb67jnx9F8.hoI1hh3oPZJnGDFK9Pe','merchant',1,'2026-12-11 01:12:42','2026-12-11 01:12:42');
INSERT INTO `users` (`id`, `name`, `email`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at`) VALUES (5,'Juan Dela Cruz','juan@kainwise.test','$2b$10$XwugxRoRxwQj2.gOzxzVWezpUx/K/qAyiFDEGwR10xiSJNcTP4yUC','user',1,'2026-12-11 01:12:42','2026-12-11 01:12:42');

-- ingredients
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (1,'Pork Belly','meat','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (2,'Chicken','meat','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (3,'Bangus','fish','kg','[\"fish\"]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (4,'Mung Beans','legumes','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (5,'Egg','dairy','pc','[\"egg\"]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (6,'Rice','grains','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (7,'Garlic','spices','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (8,'Onion','vegetables','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (9,'Tomato','vegetables','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (10,'Ginger','spices','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (11,'Kangkong','vegetables','bundle','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (12,'Malunggay','vegetables','bundle','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (13,'Sayote','vegetables','pc','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (14,'Radish','vegetables','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (15,'Sinigang Mix','condiments','pack','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (16,'Soy Sauce','condiments','ml','[\"soy\",\"gluten\"]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (17,'Vinegar','condiments','ml','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (18,'Cooking Oil','condiments','l','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (19,'Fish Sauce','condiments','ml','[\"fish\"]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (20,'Coconut Milk','condiments','can','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (21,'Bay Leaf','spices','pack','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (22,'Black Pepper','spices','g','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (23,'Salt','spices','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (24,'Squash','vegetables','kg','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (25,'String Beans','vegetables','bundle','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `ingredients` (`id`, `name`, `category`, `default_unit`, `allergens`, `created_at`, `updated_at`) VALUES (26,'Siling Labuyo','spices','g','[]','2026-12-11 01:12:41','2026-12-11 01:12:41');

-- ingredient_prices
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (1,1,380.00,'kg','DA Bantay Presyo','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (2,2,220.00,'kg','DA Bantay Presyo','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (3,3,200.00,'kg','DA Bantay Presyo','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (4,4,120.00,'kg','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (5,5,9.00,'pc','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (6,6,50.00,'kg','DA Bantay Presyo','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (7,7,160.00,'kg','DA Bantay Presyo','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (8,8,140.00,'kg','DA Bantay Presyo','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (9,9,80.00,'kg','DA Bantay Presyo','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (10,10,150.00,'kg','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (11,11,15.00,'bundle','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (12,12,10.00,'bundle','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (13,13,20.00,'pc','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (14,14,60.00,'kg','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (15,15,22.00,'pack','Grocery','LCC Naga',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (16,16,0.06,'ml','Grocery','LCC Naga',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (17,17,0.05,'ml','Grocery','LCC Naga',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (18,18,110.00,'l','Grocery','LCC Naga',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (19,19,0.08,'ml','Grocery','LCC Naga',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (20,20,45.00,'can','Grocery','LCC Naga',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (21,21,10.00,'pack','Grocery','LCC Naga',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (22,22,0.60,'g','Grocery','LCC Naga',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (23,23,30.00,'kg','Grocery','LCC Naga',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (24,24,50.00,'kg','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (25,25,25.00,'bundle','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');
INSERT INTO `ingredient_prices` (`id`, `ingredient_id`, `price`, `unit`, `source`, `location`, `updated_by`, `updated_at`) VALUES (26,26,0.50,'g','Naga City Public Market','Naga City Public Market',1,'2026-12-11 01:12:41');

-- recipes
INSERT INTO `recipes` (`id`, `name`, `description`, `category`, `servings`, `prep_time_min`, `cook_time_min`, `instructions`, `image_url`, `difficulty`, `tags`, `meal_types`, `nutrition`, `created_by`, `created_at`, `updated_at`) VALUES (1,'Pork Adobo','Classic Filipino pork stewed in soy sauce, vinegar and garlic.','ulam',4,10,45,'Marinate pork in soy sauce and garlic for 10 minutes.\nSear the pork in oil until lightly browned.\nAdd marinade, vinegar, bay leaf and pepper; do not stir until it boils.\nSimmer for 35-40 minutes until tender and the sauce reduces.',NULL,'easy','[\"high-protein\"]','[\"lunch\",\"dinner\"]','{\"calories\":520,\"protein\":28,\"carbs\":4,\"fat\":43,\"fiber\":0}',1,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `recipes` (`id`, `name`, `description`, `category`, `servings`, `prep_time_min`, `cook_time_min`, `instructions`, `image_url`, `difficulty`, `tags`, `meal_types`, `nutrition`, `created_by`, `created_at`, `updated_at`) VALUES (2,'Chicken Tinola','Ginger-based chicken soup with sayote and malunggay.','soup',4,10,35,'Sauté ginger, garlic and onion in oil.\nAdd chicken and fish sauce; cook until lightly browned.\nPour in 1 L water and simmer for 20 minutes.\nAdd sayote; cook 5 minutes. Add malunggay and turn off heat.',NULL,'easy','[\"no-pork\",\"high-protein\",\"low-calorie\"]','[\"lunch\",\"dinner\"]','{\"calories\":260,\"protein\":30,\"carbs\":8,\"fat\":12,\"fiber\":2}',1,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `recipes` (`id`, `name`, `description`, `category`, `servings`, `prep_time_min`, `cook_time_min`, `instructions`, `image_url`, `difficulty`, `tags`, `meal_types`, `nutrition`, `created_by`, `created_at`, `updated_at`) VALUES (3,'Pork Sinigang','Sour tamarind soup with pork and vegetables.','soup',4,15,60,'Boil pork with onion and tomato for 40 minutes until tender.\nAdd radish and string beans; cook 5 minutes.\nStir in sinigang mix and fish sauce to taste.\nAdd kangkong, cook 1 minute, then serve.',NULL,'medium','[]','[\"lunch\",\"dinner\"]','{\"calories\":380,\"protein\":22,\"carbs\":10,\"fat\":28,\"fiber\":3}',1,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `recipes` (`id`, `name`, `description`, `category`, `servings`, `prep_time_min`, `cook_time_min`, `instructions`, `image_url`, `difficulty`, `tags`, `meal_types`, `nutrition`, `created_by`, `created_at`, `updated_at`) VALUES (4,'Ginisang Monggo','Sautéed mung bean stew with malunggay — cheap and filling.','ulam',4,10,50,'Boil mung beans in 1.5 L water for 35-40 minutes until soft.\nSauté garlic, onion and tomato in oil.\nAdd the cooked monggo and season with fish sauce.\nAdd malunggay leaves, simmer 2 minutes and serve.',NULL,'easy','[\"no-pork\",\"pescatarian\",\"high-protein\"]','[\"lunch\",\"dinner\"]','{\"calories\":240,\"protein\":14,\"carbs\":38,\"fat\":4,\"fiber\":9}',1,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `recipes` (`id`, `name`, `description`, `category`, `servings`, `prep_time_min`, `cook_time_min`, `instructions`, `image_url`, `difficulty`, `tags`, `meal_types`, `nutrition`, `created_by`, `created_at`, `updated_at`) VALUES (5,'Ginataang Kalabasa','Squash and string beans in coconut milk — a Bicol favorite.','ulam',4,10,25,'Sauté garlic and onion in oil.\nAdd squash and coconut milk; simmer 10 minutes.\nAdd string beans and chili; cook 5 minutes.\nSeason with fish sauce and serve.',NULL,'easy','[\"no-pork\",\"pescatarian\"]','[\"lunch\",\"dinner\"]','{\"calories\":210,\"protein\":4,\"carbs\":18,\"fat\":15,\"fiber\":4}',1,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `recipes` (`id`, `name`, `description`, `category`, `servings`, `prep_time_min`, `cook_time_min`, `instructions`, `image_url`, `difficulty`, `tags`, `meal_types`, `nutrition`, `created_by`, `created_at`, `updated_at`) VALUES (6,'Fried Bangus with Egg and Rice','Simple silog-style meal: fried milkfish, egg and garlic rice.','breakfast',2,5,20,'Season bangus with salt and pepper; fry until crisp.\nFry garlic in oil, add rice and toss for garlic rice.\nFry eggs sunny side up and serve together.',NULL,'easy','[\"no-pork\",\"pescatarian\",\"high-protein\"]','[\"breakfast\"]','{\"calories\":650,\"protein\":38,\"carbs\":60,\"fat\":28,\"fiber\":1}',1,'2026-12-11 01:12:41','2026-12-11 01:12:41');

-- recipe_ingredients
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (1,1,500.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (1,7,30.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (1,16,80.000,'ml',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (1,17,60.000,'ml',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (1,18,2.000,'tbsp',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (1,21,1.000,'pack',1);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (1,22,2.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (2,2,500.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (2,7,10.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (2,8,50.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (2,10,30.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (2,12,1.000,'bundle',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (2,13,1.000,'pc',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (2,18,1.000,'tbsp',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (2,19,30.000,'ml',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (3,1,500.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (3,8,80.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (3,9,150.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (3,11,1.000,'bundle',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (3,14,200.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (3,15,1.000,'pack',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (3,19,20.000,'ml',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (3,25,1.000,'bundle',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (4,4,250.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (4,7,10.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (4,8,50.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (4,9,100.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (4,12,1.000,'bundle',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (4,18,1.000,'tbsp',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (4,19,20.000,'ml',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (5,7,10.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (5,8,50.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (5,18,1.000,'tbsp',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (5,19,15.000,'ml',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (5,20,1.000,'can',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (5,24,500.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (5,25,1.000,'bundle',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (5,26,5.000,'g',1);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (6,3,400.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (6,5,2.000,'pc',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (6,6,300.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (6,7,10.000,'g',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (6,18,4.000,'tbsp',0);
INSERT INTO `recipe_ingredients` (`recipe_id`, `ingredient_id`, `quantity`, `unit`, `is_optional`) VALUES (6,23,5.000,'g',0);

-- merchants
INSERT INTO `merchants` (`id`, `owner_id`, `name`, `description`, `area`, `barangay`, `address`, `contact`, `hours`, `latitude`, `longitude`, `status`, `created_at`, `updated_at`) VALUES (1,2,'Lola Nena\'s Carinderia','Home-style ulam near the public market.','Naga City','Dinaga','Gen. Luna St., Dinaga, Naga City','0917 000 0001','6:00 AM - 8:00 PM',NULL,NULL,'verified','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `merchants` (`id`, `owner_id`, `name`, `description`, `area`, `barangay`, `address`, `contact`, `hours`, `latitude`, `longitude`, `status`, `created_at`, `updated_at`) VALUES (2,3,'Bicol Express Eatery','Spicy Bicolano dishes and soups.','Naga City','Peñafrancia','Balatas Rd., Peñafrancia, Naga City','0917 000 0002','10:00 AM - 9:00 PM',NULL,NULL,'verified','2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `merchants` (`id`, `owner_id`, `name`, `description`, `area`, `barangay`, `address`, `contact`, `hours`, `latitude`, `longitude`, `status`, `created_at`, `updated_at`) VALUES (3,4,'Silog Hub NCF','All-day silog meals for students.','Naga City','Abella','M.T. Villanueva Ave., Naga City','0917 000 0003','6:00 AM - 2:00 PM',NULL,NULL,'pending','2026-12-11 01:12:42','2026-12-11 01:12:42');

-- menu_items
INSERT INTO `menu_items` (`id`, `merchant_id`, `recipe_id`, `name`, `description`, `price`, `servings`, `is_available`, `is_limited`, `image_url`, `allergens`, `tags`, `meal_types`, `nutrition`, `created_at`, `updated_at`) VALUES (1,1,1,'Pork Adobo (1 order)',NULL,85.00,1,1,0,NULL,'[\"soy\",\"gluten\"]','[\"high-protein\"]','[\"lunch\",\"dinner\"]',NULL,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `menu_items` (`id`, `merchant_id`, `recipe_id`, `name`, `description`, `price`, `servings`, `is_available`, `is_limited`, `image_url`, `allergens`, `tags`, `meal_types`, `nutrition`, `created_at`, `updated_at`) VALUES (2,1,4,'Ginisang Monggo',NULL,45.00,1,1,0,NULL,'[\"fish\"]','[\"no-pork\",\"pescatarian\"]','[\"lunch\",\"dinner\"]',NULL,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `menu_items` (`id`, `merchant_id`, `recipe_id`, `name`, `description`, `price`, `servings`, `is_available`, `is_limited`, `image_url`, `allergens`, `tags`, `meal_types`, `nutrition`, `created_at`, `updated_at`) VALUES (3,1,NULL,'Plain Rice',NULL,15.00,1,1,0,NULL,'[]','[\"vegan\",\"vegetarian\",\"no-pork\"]','[\"breakfast\",\"lunch\",\"dinner\"]',NULL,'2026-12-11 01:12:41','2026-12-11 01:12:41');
INSERT INTO `menu_items` (`id`, `merchant_id`, `recipe_id`, `name`, `description`, `price`, `servings`, `is_available`, `is_limited`, `image_url`, `allergens`, `tags`, `meal_types`, `nutrition`, `created_at`, `updated_at`) VALUES (4,2,5,'Ginataang Kalabasa',NULL,55.00,1,1,0,NULL,'[\"fish\"]','[\"no-pork\",\"pescatarian\"]','[\"lunch\",\"dinner\"]',NULL,'2026-12-11 01:12:42','2026-12-11 01:12:42');
INSERT INTO `menu_items` (`id`, `merchant_id`, `recipe_id`, `name`, `description`, `price`, `servings`, `is_available`, `is_limited`, `image_url`, `allergens`, `tags`, `meal_types`, `nutrition`, `created_at`, `updated_at`) VALUES (5,2,3,'Pork Sinigang (good for 2)',NULL,160.00,2,1,1,NULL,'[\"fish\"]','[]','[\"lunch\",\"dinner\"]',NULL,'2026-12-11 01:12:42','2026-12-11 01:12:42');
INSERT INTO `menu_items` (`id`, `merchant_id`, `recipe_id`, `name`, `description`, `price`, `servings`, `is_available`, `is_limited`, `image_url`, `allergens`, `tags`, `meal_types`, `nutrition`, `created_at`, `updated_at`) VALUES (6,2,2,'Chicken Tinola',NULL,90.00,1,1,0,NULL,'[\"fish\"]','[\"no-pork\",\"high-protein\"]','[\"lunch\",\"dinner\"]','{\"calories\":300,\"protein\":32,\"carbs\":9,\"fat\":14,\"fiber\":2}','2026-12-11 01:12:42','2026-12-11 01:12:42');
INSERT INTO `menu_items` (`id`, `merchant_id`, `recipe_id`, `name`, `description`, `price`, `servings`, `is_available`, `is_limited`, `image_url`, `allergens`, `tags`, `meal_types`, `nutrition`, `created_at`, `updated_at`) VALUES (7,3,6,'Bangsilog',NULL,95.00,1,1,0,NULL,'[\"fish\",\"egg\"]','[\"no-pork\",\"pescatarian\"]','[\"breakfast\"]',NULL,'2026-12-11 01:12:42','2026-12-11 01:12:42');
INSERT INTO `menu_items` (`id`, `merchant_id`, `recipe_id`, `name`, `description`, `price`, `servings`, `is_available`, `is_limited`, `image_url`, `allergens`, `tags`, `meal_types`, `nutrition`, `created_at`, `updated_at`) VALUES (8,3,NULL,'Tapsilog',NULL,99.00,1,0,0,NULL,NULL,'[]','[\"breakfast\"]',NULL,'2026-12-11 01:12:42','2026-12-11 01:12:42');

-- feedback
INSERT INTO `feedback` (`id`, `user_id`, `type`, `subject`, `message`, `rating`, `target_type`, `target_id`, `status`, `admin_response`, `created_at`, `updated_at`) VALUES (1,5,'other','Sulit!','Malambot ang karne at tama ang alat. Babalik ako.',5,'menu',1,'open',NULL,'2026-12-11 01:12:42','2026-12-11 01:12:42');
INSERT INTO `feedback` (`id`, `user_id`, `type`, `subject`, `message`, `rating`, `target_type`, `target_id`, `status`, `admin_response`, `created_at`, `updated_at`) VALUES (2,5,'other','Masarap at mura','Busog na sa ₱45, kulang lang ng konting asin.',4,'menu',2,'open',NULL,'2026-12-11 01:12:42','2026-12-11 01:12:42');
INSERT INTO `feedback` (`id`, `user_id`, `type`, `subject`, `message`, `rating`, `target_type`, `target_id`, `status`, `admin_response`, `created_at`, `updated_at`) VALUES (3,NULL,'other','Okay lang','Medyo matabang ang sabaw pero malaki ang serving.',3,'menu',6,'open',NULL,'2026-12-11 01:12:42','2026-12-11 01:12:42');
INSERT INTO `feedback` (`id`, `user_id`, `type`, `subject`, `message`, `rating`, `target_type`, `target_id`, `status`, `admin_response`, `created_at`, `updated_at`) VALUES (4,5,'other','Paborito ko','Tamang anghang, creamy ang gata.',5,'menu',4,'open',NULL,'2026-12-11 01:12:42','2026-12-11 01:12:42');

SET FOREIGN_KEY_CHECKS = 1;

SELECT 'users' t, COUNT(*) n FROM users UNION ALL SELECT 'ingredients', COUNT(*) FROM ingredients UNION ALL SELECT 'recipes', COUNT(*) FROM recipes UNION ALL SELECT 'merchants', COUNT(*) FROM merchants UNION ALL SELECT 'menu_items', COUNT(*) FROM menu_items UNION ALL SELECT 'reviews', COUNT(*) FROM feedback;
