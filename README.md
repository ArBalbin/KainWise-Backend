# KAINWISE API (NestJS + MySQL)

Backend for KAINWISE: recipes, ingredient prices, merchants and the cook / buy / compare recommendation engine.

## 1. Setup

Requirements: **Node 18+**, **MySQL 8.0.16+** (CHECK constraints need 8.0.16 or later; MariaDB 10.4+ also works).

```bash
npm install
cp .env.example .env        # then fill in DB_PASSWORD and JWT_SECRET
npm run db:reset            # = db:schema (create DB + tables) + db:seed (sample data)
npm run start:dev           # http://localhost:3000
```

Check it's running: `GET http://localhost:3000/health`.

| Script | What it does |
|---|---|
| `npm run db:schema` | Runs `database/schema.sql`. **Drops and recreates all tables.** |
| `npm run db:seed` | Clears the tables and loads `database/seed-data/*.json` + the admin account |
| `npm run start:dev` | Dev server with auto-reload |
| `npm run build && npm run start:prod` | Production build |

**Already have the DB from an earlier version?** Run the files in `database/migrations/` in order (`001_allergens_tags_nutrition.sql`, then `002_hours_reviews_soldout.sql`) once in Workbench. They add the new columns without deleting your data.

**Or set up the DB in MySQL Workbench (no Node needed):** open and run `database/schema.sql`, then `database/seed.sql` (run the seed only once, on empty tables). Then just `npm run start:dev`.

### Seed accounts

| Role | Email | Password |
|---|---|---|
| admin | admin@kainwise.test | `Admin@12345` (set with `ADMIN_PASSWORD` in `.env`) |
| merchant | nena@kainwise.test, jun@kainwise.test, mae@kainwise.test | `Merchant@123` (set with `SEED_MERCHANT_PASSWORD`) |
| user | juan@kainwise.test | `User@1234` (set with `SEED_USER_PASSWORD`) |

These defaults are public. **Set your own three passwords in `.env` before seeding any shared or live database.**

### Using the frontend's `src/data/`

Put the frontend data into `database/seed-data/` as JSON in this shape, then run `npm run db:seed`:

- `ingredients.json`: `[{ name, category, unit, price, source, location, allergens }]`
- `recipes.json`: `[{ name, description, category, servings, prepTime, cookTime, instructions: [..], image, difficulty, tags, mealTypes, nutrition, ingredients: [{ name, quantity, unit, optional }] }]`
- `merchants.json`: `[{ name, description, area, barangay, address, contact, hours, status, owner: { name, email }, menu: [{ name, price, servings, recipe, description, isAvailable, isLimited, allergens, tags, mealTypes, nutrition }] }]`
- `reviews.json`: `[{ user, menuItem, rating, subject, message }]`. `user` is a seeded account's email, or `null` for anonymous. `menuItem` is the menu item's name

Allowed values for `allergens`, `tags`, `mealTypes` and `nutrition` are listed under **Food metadata** below.

Recipe ingredients and menu `recipe` fields are matched **by name**, so the names have to be the same in each file. If a unit is invalid or an ingredient name is unknown, the seed stops with an error that names it.

**Valid units:** `g kg ml l tsp tbsp cup pc pack bundle can clove`

---

## 2. Project structure

```
database/
  schema.sql            all 11 tables + v_current_prices view
  queries.sql           reference queries (for the manuscript)
  seed-data/*.json      seed data
src/
  main.ts               CORS, validation pipe, error filter
  app.module.ts         global JWT + role guards
  common/               auth decorators/guards, units conversion, constants
  entities/             TypeORM entities (one file)
  modules/
    auth/               register, login, me
    ingredients/        list + admin price updates; PricingService (latest price lookup)
    recipes/            CRUD + costing
    merchants/          merchants + menu (owner checks)
    user-data/          favorites, pantry, feedback
    users/              admin: list users, change roles
    recommend/          engine.ts (pure logic) + endpoints
    activity/           activity_log writer + admin viewer (FR 15)
  scripts/              run-schema.ts, seed.ts
```

### The recommendation engine
`src/modules/recommend/engine.ts` contains **pure functions** (`recommendCook`, `recommendBuy`, `compare`) that work on plain objects. To make the results match the frontend exactly, copy the scoring and sorting rules from `src/lib/engine.js` into those functions. The service layer already handles loading the data.

### How prices work
- `ingredient_prices` is a **history** table. `PUT /ingredients/:id/price` adds a row, so old prices are kept for charts and audits.
- The current price is the newest row. If you pass `location`, the newest price *from that location* is used first.
- Costs convert units within each family (g↔kg, ml↔l↔tsp↔tbsp↔cup). Count units (pc, pack, bundle, can, clove) only match the same unit. A line that can't be converted gets `cost: null`, and the result shows `complete: false`.

---

## 3. API reference

Base URL: `http://localhost:3000`. JSON in, JSON out.
Auth: send `Authorization: Bearer <accessToken>`. 🔓 = public · 👤 = any logged-in user · 🏪 = merchant (own store only) · 🛡 = admin

Errors always look like: `{ statusCode, message, error, path, timestamp }`. `message` is an array when validation fails.

### Auth
| Method | Path | Access | Body / notes |
|---|---|---|---|
| POST | `/auth/register` | 🔓 | `{ name, email, password (min 8), role?: "user"\|"merchant" }`. For merchants also send `storeName`, `barangay` (`area`, `address`, `contact` are optional). The store starts as **pending**. Returns `{ accessToken, user, merchant }` |
| POST | `/auth/login` | 🔓 | `{ email, password }` → `{ accessToken, user }` |
| GET | `/auth/me` | 👤 | `{ user, merchant }` (merchant is null for non-merchants) |

### Food metadata (allergens, tags, meal types, nutrition)
Allowed values. Anything else returns **400**. Values are lowercased automatically.

| Field | Allowed values |
|---|---|
| `allergens` | `fish shellfish egg soy peanut gluten dairy` |
| `tags` | `vegetarian vegan pescatarian no-pork high-protein low-calorie` |
| `mealTypes` | `breakfast lunch dinner merienda` |
| `nutrition` | object, per serving: `{ calories, protein, carbs, fat, fiber }`. All optional, numbers ≥ 0. Other keys are rejected |
| `difficulty` | text up to 20 characters (recipes only), e.g. `easy`, `medium`, `hard` |

- **Ingredients** have `allergens` (always an array, `[]` = none).
- **Recipes** get `allergens` **computed** from their ingredients, including optional ones, so it can't be set directly. A recipe also has `tags`, `mealTypes`, `nutrition` and `difficulty`.
- **Menu items** have `allergens`, `tags`, `mealTypes`, `nutrition` and `isLimited` (default `false`).
  ⚠️ For menu items, `allergens: null` means **not declared yet**, while `allergens: []` means **declared: no allergens**. Show these differently in the UI.
- Filters on `GET /recipes` and `GET /menu` (query parameters). `/recommend/cook` and `/recommend/buy` accept only `excludeAllergens`, in the request body:
  - `excludeAllergens=fish,dairy` hides anything containing those allergens. On menus it **also hides items with undeclared allergens**, because their safety can't be confirmed.
  - `tags=no-pork,high-protein` returns only items that have **all** of these tags (recipes and menu).
  - `mealType=breakfast` returns items with **any** of these meal types (recipes and menu).
  - `difficulty=easy` works on recipes only.
  - `isLimited=true` works on the menu only.

### Recipes
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/recipes` | 🔓 | Query: `search, category, maxCost, location`. Each recipe includes `estimatedCost { total, totalWithOptional, perServing, complete }` |
| GET | `/recipes/:id` | 🔓 | Query: `servings` (rescales quantities and cost), `location`. `ingredients[]` includes a cost for each line |
| POST | `/recipes` | 🛡 | `{ name, servings, description?, category?, prepTimeMin?, cookTimeMin?, instructions?: string[], imageUrl?, difficulty?, tags?, mealTypes?, nutrition?, ingredients: [{ ingredientId, quantity, unit, isOptional? }] }` |
| PUT | `/recipes/:id` | 🛡 | Any subset of the fields above. Sending `ingredients` replaces the whole list |
| DELETE | `/recipes/:id` | 🛡 | 204 |

### Ingredients
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/ingredients` | 🔓 | Query: `search, category, location`. Each item includes `currentPrice` |
| GET | `/ingredients/:id` | 🔓 | Includes `priceHistory` (last 30) |
| POST | `/ingredients` | 🛡 | `{ name, defaultUnit, category?, allergens?, price?, source?, location? }` |
| PUT | `/ingredients/:id` | 🛡 | `{ name?, category?, defaultUnit?, allergens? }`. Use this to fix an ingredient's allergens |
| PUT | `/ingredients/:id/price` | 🛡 | `{ price (≥0), unit?, source?, location? }`. Adds a row to the price history |

### Merchants
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/merchants` | 🔓 | Query: `search, area, barangay`. Public users only see **verified** stores. Admins can also filter by `status` |
| GET | `/merchants/me` | 🏪 | The logged-in merchant's own store with its full menu |
| GET | `/merchants/:id` | 🔓 | Includes `menuItems`, sold-out ones too (listed last). Pending or suspended stores are visible only to their owner and admins |
| PUT | `/merchants/:id` | 🏪/🛡 | `{ name?, description?, area?, barangay?, address?, contact?, hours?, latitude?, longitude? }`. `hours` is free text up to 120 characters, e.g. `"6:00 AM - 8:00 PM"` |
| PUT | `/merchants/:id/status` | 🛡 | `{ status: "pending"\|"verified"\|"suspended", reason? }` |

### Menu
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/menu` | 🔓 | Query: `merchantId, recipeId, search, barangay, maxPrice, available`. Returns items from **verified** stores, **including sold-out ones** (`isAvailable: false`) so the UI can show a "Sold out" label. Sold-out items are listed last. `available=true` hides them |
| POST | `/menu` | 🏪/🛡 | `{ name, price (≥0), servings?, recipeId?, description?, isAvailable?, isLimited?, imageUrl?, allergens?, tags?, mealTypes?, nutrition? }`. Admins must also send `merchantId` |
| PUT | `/menu/:id` | 🏪/🛡 | Any subset of the fields above |
| DELETE | `/menu/:id` | 🏪/🛡 | 204 |

A suspended merchant can't edit their store or menu.

### Favorites / Pantry
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/favorites` | 👤 | Includes the recipe or menu item (with its merchant) |
| POST | `/favorites` | 👤 | `{ recipeId }` **or** `{ menuItemId }`. Safe to repeat: the same favorite isn't added twice |
| DELETE | `/favorites/:id` | 👤 | 204 |
| GET | `/pantry` | 👤 | Includes the ingredient for each item |
| PUT | `/pantry` | 👤 | `{ items: [{ ingredientId, quantity?, unit? }] }`. **Replaces** the whole pantry |

### Feedback
| Method | Path | Access | Notes |
|---|---|---|---|
| POST | `/feedback` | 🔓 | `{ subject, message, type?: bug\|suggestion\|price_report\|merchant_report\|other, rating?: 1-5, targetType?: recipe\|menu\|ingredient, targetId? }`. Send `targetType` and `targetId` together or not at all, and the target must exist. If a token is sent, the feedback is linked to that user |
| GET | `/feedback/reviews` | 🔓 | Query: `menuItemId` **or** `merchantId` (exactly one), plus `page` and `limit`. Returns `{ count, averageRating, reviews: [{ id, rating, subject, message, createdAt, user: { name } \| null, menuItem: { id, name } }] }`. Only includes rated `targetType: "menu"` feedback that hasn't been dismissed. Shows the reviewer's **name only**, never their email. `user: null` means the review was anonymous |
| GET | `/feedback` | 🛡 | Query: `status, type, targetType, targetId` |
| PUT | `/feedback/:id` | 🛡 | `{ status?: open\|in_review\|resolved\|dismissed, adminResponse? }` |

Setting a review's status to `dismissed` hides it from the public reviews.

### Users (admin)
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/users` | 🛡 | Query: `search` (name or email), `role`, `page`, `limit`. Returns `{ data: [{ id, name, email, role }], total, page, limit }`. Password hashes are never returned |
| PUT | `/users/:id/role` | 🛡 | `{ role: "user"\|"merchant"\|"admin" }`. Admins **can't change their own role** (403). Logged as `USER_ROLE_UPDATE` |

Changing someone's role to `merchant` doesn't create a store for them. Merchants who sign up through `/auth/register` get one automatically.

### Activity log (FR 15)
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/activity` | 🛡 | Query: `role, action, entityType, actorId, page, limit`. Returns `{ data, total, page, limit }` |

These actions are logged: `INGREDIENT_CREATE, INGREDIENT_UPDATE, INGREDIENT_PRICE_UPDATE, RECIPE_CREATE/UPDATE/DELETE, MERCHANT_UPDATE, MERCHANT_STATUS_UPDATE, MENU_CREATE/UPDATE/DELETE, FEEDBACK_UPDATE, USER_ROLE_UPDATE`.

### Recommendations
All three are 🔓. If you send a token, the user's saved pantry can be used.

**POST `/recommend/cook`**: "What can I cook?"
```json
{ "ingredientIds": [4, 7, 8], "usePantry": true, "budget": 150, "servings": 4,
  "minMatch": 50, "category": "ulam", "location": "Naga City Public Market", "limit": 10 }
```
If `ingredientIds` is left out and the user is logged in, the pantry is used. Results are sorted by `matchPct` (highest first), then `missingCost` (lowest first). Each result has `matchPct, have[], missing[], missingCost, fullCost, costPerServing`.

**POST `/recommend/buy`**: "What can I buy with ₱X?"
```json
{ "budget": 100, "people": 2, "barangay": "Dinaga", "limit": 10 }
```
Sold-out items are never included. Each result has `orders, total, perPerson, remainingBudget`, plus `homeCookCost` and `cheaperToCookBy` when the menu item is linked to a recipe.

**POST `/compare`**: cook at home vs. buy
```json
{ "recipeId": 1, "servings": 2, "usePantry": true, "barangay": "Dinaga" }
```
Returns `{ cook: { total, perPerson, lines }, buy: { cheapest, options }, verdict: "cook"|"buy"|"cook_only", savings, savingsPct }`. Menu items count as matches when their `recipeId` is this recipe or their name contains the recipe's name.

---

## 4. Frontend quick start (for Member 2)

Live API: `https://kainwise-backend.onrender.com` (free Render plan: the first request after a pause is slow). Local API: `http://localhost:3000`.

```js
const API = 'https://kainwise-backend.onrender.com'; // or 'http://localhost:3000'
const { accessToken } = await fetch(`${API}/auth/login`, {
  method: 'POST', headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ email, password }),
}).then(r => r.json());
localStorage.setItem('token', accessToken);

const authed = (path, opts = {}) => fetch(`${API}${path}`, {
  ...opts,
  headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('token')}`, ...opts.headers },
}).then(r => r.json());
```
CORS origins are set with `CORS_ORIGIN` (comma-separated, no trailing slash; default `http://localhost:5173`). In Render, add the deployed frontend URL there, for example `http://localhost:5173,https://kain-wise.vercel.app`.

Import `KAINWISE.postman_collection.json` into Postman. **Login** requests save `{{token}}` automatically.

---

## 5. Deployment (Render + TiDB Cloud)

The API runs on a Render web service and the database on TiDB Cloud Starter (MySQL-compatible, TLS required).

### Database connection over SSL
Both `src/config/database.ts` and `src/scripts/run-schema.ts` read `DB_CA`. When it is set, the connection uses SSL and verifies the server certificate. TiDB Cloud certificates come from Let's Encrypt, so `DB_CA` is the **ISRG Root X1** certificate (`https://letsencrypt.org/certs/isrgrootx1.pem`). Leave `DB_CA` unset for a local MySQL.

### Load the data (once, from your computer)
1. In TiDB Cloud, create a Starter instance and open **Connect** to get the host, port (`4000`), user (it ends with `.root`) and password.
2. Back up your local `.env` **outside the project folder**, then set `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=kainwise` and `DB_CA="<full certificate, with the BEGIN and END lines>"`.
3. Set your own `ADMIN_PASSWORD`, `SEED_MERCHANT_PASSWORD` and `SEED_USER_PASSWORD`. The defaults in this README are public.
4. Run `npm run db:reset`. ⚠️ This **drops all tables** in the database that `.env` points to.
5. Restore your local `.env`.

### Render web service
| Setting | Value |
|---|---|
| Build command | `npm ci --include=dev && npm run build` |
| Start command | `npm run start:prod` |
| Health check path | `/health` |

Environment variables: `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME`, `DB_CA`, `JWT_SECRET` (long and random), `JWT_EXPIRES_IN`, `CORS_ORIGIN` (the frontend's URL), `NODE_VERSION=22`. Don't set `PORT`; Render provides it. In Render's "Add from .env" box, quotes around `DB_CA` are fine, but check that the saved value has no quotes.

On Render's free plan the service sleeps when idle, so the first request is slow. TiDB Cloud Starter has monthly usage limits on its free tier.
