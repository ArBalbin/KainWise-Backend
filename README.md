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

You can also run the SQL yourself: `mysql -u root -p < database/schema.sql`.

### Seed accounts

| Role | Email | Password |
|---|---|---|
| admin | admin@kainwise.test | `Admin@12345` (from `.env`) |
| merchant | nena@kainwise.test, jun@kainwise.test, mae@kainwise.test | `Merchant@123` |
| user | juan@kainwise.test | `User@1234` |

### Using the frontend's `src/data/`

Put the frontend data into `database/seed-data/` as JSON in this shape, then run `npm run db:seed`:

- `ingredients.json`: `[{ name, category, unit, price, source, location }]`
- `recipes.json`: `[{ name, description, category, servings, prepTime, cookTime, instructions: [..], image, ingredients: [{ name, quantity, unit, optional }] }]`
- `merchants.json`: `[{ name, area, barangay, address, contact, status, owner: { name, email }, menu: [{ name, price, servings, recipe }] }]`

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

### Recipes
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/recipes` | 🔓 | Query: `search, category, maxCost, location`. Each recipe includes `estimatedCost { total, totalWithOptional, perServing, complete }` |
| GET | `/recipes/:id` | 🔓 | Query: `servings` (rescales quantities and cost), `location`. `ingredients[]` includes a cost for each line |
| POST | `/recipes` | 🛡 | `{ name, servings, description?, category?, prepTimeMin?, cookTimeMin?, instructions?: string[], imageUrl?, ingredients: [{ ingredientId, quantity, unit, isOptional? }] }` |
| PUT | `/recipes/:id` | 🛡 | Any subset of the fields above. Sending `ingredients` replaces the whole list |
| DELETE | `/recipes/:id` | 🛡 | 204 |

### Ingredients
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/ingredients` | 🔓 | Query: `search, category, location`. Each item includes `currentPrice` |
| GET | `/ingredients/:id` | 🔓 | Includes `priceHistory` (last 30) |
| POST | `/ingredients` | 🛡 | `{ name, defaultUnit, category?, price?, source?, location? }` |
| PUT | `/ingredients/:id/price` | 🛡 | `{ price (≥0), unit?, source?, location? }`. Adds a row to the price history |

### Merchants
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/merchants` | 🔓 | Query: `search, area, barangay`. Public users only see **verified** stores. Admins can also filter by `status` |
| GET | `/merchants/me` | 🏪 | The logged-in merchant's own store with its full menu |
| GET | `/merchants/:id` | 🔓 | Includes `menuItems`. Pending or suspended stores are visible only to their owner and admins |
| PUT | `/merchants/:id` | 🏪/🛡 | `{ name?, description?, area?, barangay?, address?, contact?, latitude?, longitude? }` |
| PUT | `/merchants/:id/status` | 🛡 | `{ status: "pending"\|"verified"\|"suspended", reason? }` |

### Menu
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/menu` | 🔓 | Query: `merchantId, recipeId, search, barangay, maxPrice`. Only items that are available from verified stores, unless the owner or an admin is asking for their own `merchantId` |
| POST | `/menu` | 🏪/🛡 | `{ name, price (≥0), servings?, recipeId?, description?, isAvailable?, imageUrl? }`. Admins must also send `merchantId` |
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
| POST | `/feedback` | 🔓 | `{ subject, message, type?: bug\|suggestion\|price_report\|merchant_report\|other, rating?: 1-5 }`. If a token is sent, the feedback is linked to that user |
| GET | `/feedback` | 🛡 | Query: `status, type` |
| PUT | `/feedback/:id` | 🛡 | `{ status?: open\|in_review\|resolved\|dismissed, adminResponse? }` |

### Activity log (FR 15)
| Method | Path | Access | Notes |
|---|---|---|---|
| GET | `/activity` | 🛡 | Query: `role, action, entityType, actorId, page, limit`. Returns `{ data, total, page, limit }` |

These actions are logged: `INGREDIENT_CREATE, INGREDIENT_PRICE_UPDATE, RECIPE_CREATE/UPDATE/DELETE, MERCHANT_UPDATE, MERCHANT_STATUS_UPDATE, MENU_CREATE/UPDATE/DELETE, FEEDBACK_UPDATE`.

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
Each result has `orders, total, perPerson, remainingBudget`, plus `homeCookCost` and `cheaperToCookBy` when the menu item is linked to a recipe.

**POST `/compare`**: cook at home vs. buy
```json
{ "recipeId": 1, "servings": 2, "usePantry": true, "barangay": "Dinaga" }
```
Returns `{ cook: { total, perPerson, lines }, buy: { cheapest, options }, verdict: "cook"|"buy"|"cook_only", savings, savingsPct }`. Menu items count as matches when their `recipeId` is this recipe or their name contains the recipe's name.

---

## 4. Frontend quick start (for Member 2)

```js
const API = 'http://localhost:3000';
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
CORS origins are set with `CORS_ORIGIN` in `.env` (default Vite port 5173).

Import `KAINWISE.postman_collection.json` into Postman. **Login** requests save `{{token}}` automatically.
