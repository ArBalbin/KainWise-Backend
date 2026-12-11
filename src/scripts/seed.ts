/**
 * Seeds the DB from database/seed-data/*.json (copied from the frontend's src/data/).
 * Safe to re-run: it clears the content tables first. Usage: npm run db:seed
 */
import 'dotenv/config';
import * as bcrypt from 'bcrypt';
import { readFileSync } from 'fs';
import { join } from 'path';
import { DataSource } from 'typeorm';
import {
  Allergen, ALLERGENS, MealType, MEAL_TYPES, Nutrition, NUTRITION_KEYS, Tag, TAGS, Unit, UNITS,
} from '../common/constants';
import { dbOptions } from '../config/database';
import {
  Feedback, Ingredient, IngredientPrice, MenuItem, Merchant, Recipe, RecipeIngredient, User,
} from '../entities';

const dir = join(__dirname, '../../database/seed-data');
const load = <T>(f: string): T => JSON.parse(readFileSync(join(dir, f), 'utf8'));

interface SeedIngredient { name: string; category?: string; unit: string; price?: number; source?: string; location?: string; allergens?: string[] }
interface SeedRecipe {
  name: string; description?: string; category?: string; servings?: number; prepTime?: number; cookTime?: number;
  instructions?: string[] | string; image?: string;
  difficulty?: string; tags?: string[]; mealTypes?: string[]; nutrition?: Nutrition;
  ingredients: { name: string; quantity: number; unit: string; optional?: boolean }[];
}
interface SeedMerchant {
  name: string; description?: string; area?: string; barangay?: string; address?: string; contact?: string;
  hours?: string;
  status?: 'pending' | 'verified' | 'suspended';
  owner?: { name: string; email: string };
  menu?: {
    name: string; price: number; servings?: number; recipe?: string; description?: string;
    isAvailable?: boolean; isLimited?: boolean; allergens?: string[] | null; tags?: string[]; mealTypes?: string[]; nutrition?: Nutrition;
  }[];
}

interface SeedReview { user: string | null; menuItem: string; rating: number; subject: string; message: string }

const unit = (u: string, ctx: string): Unit => {
  const v = u.toLowerCase().trim() as Unit;
  if (!UNITS.includes(v)) throw new Error(`Invalid unit "${u}" in ${ctx}. Allowed: ${UNITS.join(', ')}`);
  return v;
};

/** Validate a list against the allowed values (same rules as the API). */
function list<T extends string>(values: string[] | undefined, allowed: readonly T[], what: string, ctx: string): T[] {
  return (values ?? []).map((v) => {
    const x = v.trim().toLowerCase() as T;
    if (!allowed.includes(x)) throw new Error(`Invalid ${what} "${v}" in ${ctx}. Allowed: ${allowed.join(', ')}`);
    return x;
  });
}

function nutrition(n: Nutrition | undefined, ctx: string): Nutrition | null {
  if (!n) return null;
  for (const [k, v] of Object.entries(n)) {
    if (!(NUTRITION_KEYS as readonly string[]).includes(k)) throw new Error(`Unknown nutrition key "${k}" in ${ctx}`);
    if (typeof v !== 'number' || v < 0) throw new Error(`Nutrition "${k}" must be a number >= 0 in ${ctx}`);
  }
  return n;
}

async function main() {
  const ds = await new DataSource(dbOptions()).initialize();
  const rounds = Number(process.env.BCRYPT_SALT_ROUNDS ?? 10);

  await ds.transaction(async (em) => {
    await em.query('SET FOREIGN_KEY_CHECKS = 0');
    for (const t of ['activity_log', 'feedback', 'pantry', 'favorites', 'menu_items', 'merchants',
      'recipe_ingredients', 'recipes', 'ingredient_prices', 'ingredients', 'users']) {
      await em.query(`TRUNCATE TABLE ${t}`);
    }
    await em.query('SET FOREIGN_KEY_CHECKS = 1');

    // --- admin ---
    const admin = await em.save(em.create(User, {
      name: process.env.ADMIN_NAME ?? 'KAINWISE Admin',
      email: (process.env.ADMIN_EMAIL ?? 'admin@kainwise.test').toLowerCase(),
      passwordHash: await bcrypt.hash(process.env.ADMIN_PASSWORD ?? 'Admin@12345', rounds),
      role: 'admin',
    }));

    // --- ingredients + prices ---
    const ingByName = new Map<string, Ingredient>();
    for (const s of load<SeedIngredient[]>('ingredients.json')) {
      if (s.price !== undefined && s.price < 0) throw new Error(`Negative price for ${s.name}`);
      const ing = await em.save(em.create(Ingredient, {
        name: s.name, category: s.category ?? null, defaultUnit: unit(s.unit, s.name),
        allergens: list<Allergen>(s.allergens, ALLERGENS, 'allergen', s.name),
      }));
      ingByName.set(s.name.toLowerCase(), ing);
      if (s.price !== undefined) {
        await em.save(em.create(IngredientPrice, {
          ingredientId: ing.id, price: s.price, unit: ing.defaultUnit,
          source: s.source ?? 'seed', location: s.location ?? null, updatedBy: admin.id,
        }));
      }
    }

    // --- recipes ---
    const recipeByName = new Map<string, Recipe>();
    for (const s of load<SeedRecipe[]>('recipes.json')) {
      const recipe = await em.save(em.create(Recipe, {
        name: s.name, description: s.description ?? null, category: s.category ?? null,
        servings: s.servings ?? 1, prepTimeMin: s.prepTime ?? null, cookTimeMin: s.cookTime ?? null,
        instructions: Array.isArray(s.instructions) ? s.instructions.join('\n') : s.instructions ?? null,
        imageUrl: s.image ?? null, createdBy: admin.id,
        difficulty: s.difficulty?.toLowerCase() ?? null,
        tags: list<Tag>(s.tags, TAGS, 'tag', s.name),
        mealTypes: list<MealType>(s.mealTypes, MEAL_TYPES, 'meal type', s.name),
        nutrition: nutrition(s.nutrition, s.name),
      }));
      recipeByName.set(s.name.toLowerCase(), recipe);
      for (const ri of s.ingredients) {
        const ing = ingByName.get(ri.name.toLowerCase());
        if (!ing) throw new Error(`Recipe "${s.name}" uses unknown ingredient "${ri.name}" — add it to ingredients.json`);
        await em.save(em.create(RecipeIngredient, {
          recipeId: recipe.id, ingredientId: ing.id, quantity: ri.quantity,
          unit: unit(ri.unit, `${s.name} → ${ri.name}`), isOptional: !!ri.optional,
        }));
      }
    }

    // --- merchants (+ owner accounts) + menu ---
    const merchantPw = await bcrypt.hash(process.env.SEED_MERCHANT_PASSWORD ?? 'Merchant@123', rounds);
    for (const s of load<SeedMerchant[]>('merchants.json')) {
      let ownerId: number | null = null;
      if (s.owner) {
        const owner = await em.save(em.create(User, {
          name: s.owner.name, email: s.owner.email.toLowerCase(), passwordHash: merchantPw, role: 'merchant',
        }));
        ownerId = owner.id;
      }
      const m = await em.save(em.create(Merchant, {
        ownerId, name: s.name, description: s.description ?? null, area: s.area ?? null,
        barangay: s.barangay ?? null, address: s.address ?? null, contact: s.contact ?? null,
        hours: s.hours ?? null,
        status: s.status ?? 'pending',
      }));
      for (const item of s.menu ?? []) {
        if (item.price < 0) throw new Error(`Negative price for ${s.name} → ${item.name}`);
        const recipe = item.recipe ? recipeByName.get(item.recipe.toLowerCase()) : undefined;
        if (item.recipe && !recipe) console.warn(`⚠ menu item "${item.name}" links unknown recipe "${item.recipe}"`);
        await em.save(em.create(MenuItem, {
          merchantId: m.id, recipeId: recipe?.id ?? null, name: item.name,
          description: item.description ?? null, price: item.price, servings: item.servings ?? 1,
          isAvailable: item.isAvailable ?? true,
          isLimited: !!item.isLimited,
          // null/missing = allergens not declared; [] = declared allergen-free
          allergens: item.allergens === undefined || item.allergens === null
            ? null : list<Allergen>(item.allergens, ALLERGENS, 'allergen', `${s.name} → ${item.name}`),
          tags: list<Tag>(item.tags, TAGS, 'tag', item.name),
          mealTypes: list<MealType>(item.mealTypes, MEAL_TYPES, 'meal type', item.name),
          nutrition: nutrition(item.nutrition, item.name),
        }));
      }
    }

    // demo regular user
    await em.save(em.create(User, {
      name: 'Juan Dela Cruz', email: 'juan@kainwise.test',
      passwordHash: await bcrypt.hash(process.env.SEED_USER_PASSWORD ?? 'User@1234', rounds), role: 'user',
    }));

    // sample menu reviews (feedback with targetType = 'menu')
    for (const r of load<SeedReview[]>('reviews.json')) {
      const item = await em.findOneBy(MenuItem, { name: r.menuItem });
      if (!item) throw new Error(`reviews.json: unknown menu item "${r.menuItem}"`);
      const user = r.user ? await em.findOneBy(User, { email: r.user.toLowerCase() }) : null;
      if (r.user && !user) throw new Error(`reviews.json: unknown user "${r.user}"`);
      await em.save(em.create(Feedback, {
        userId: user?.id ?? null, type: 'other', subject: r.subject, message: r.message,
        rating: r.rating, targetType: 'menu', targetId: item.id,
      }));
    }
  });

  const counts = await Promise.all(
    ['users', 'ingredients', 'ingredient_prices', 'recipes', 'recipe_ingredients', 'merchants', 'menu_items', 'feedback']
      .map(async (t) => `${t}=${(await ds.query(`SELECT COUNT(*) c FROM ${t}`))[0].c}`),
  );
  console.log('✔ Seed complete:', counts.join(', '));
  await ds.destroy();
}

main().catch((e) => {
  console.error('✖ Seed failed:', e.message);
  process.exit(1);
});