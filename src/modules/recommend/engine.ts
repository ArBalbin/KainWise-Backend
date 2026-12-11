/**
 * KAINWISE recommendation engine — PURE functions (no DB access).
 *
 * ⚠️  This is the server copy of the frontend's src/lib/engine.js.
 *     To guarantee identical results, keep the scoring / sorting rules here in
 *     sync with engine.js (or paste engine.js's logic into these functions —
 *     the inputs below are already plain objects like the frontend uses).
 */
import { round2 } from '../../common/units';

export interface EngineLine {
  ingredientId: number;
  name: string;
  quantity: number;
  unit: string;
  isOptional: boolean;
  cost: number | null;
}

export interface EngineRecipe {
  id: number;
  name: string;
  category: string | null;
  servings: number;
  imageUrl: string | null;
  allergens: string[];
  lines: EngineLine[]; // already scaled to requested servings
}

export interface EngineMenuItem {
  id: number;
  name: string;
  price: number;
  servings: number;
  recipeId: number | null;
  allergens: string[] | null; // null = not declared by the merchant
  isLimited: boolean;
  merchant: { id: number; name: string; barangay: string | null; area: string | null };
}

// ---------------------------------------------------------------------------
// COOK: "what can I cook with what I have (and my budget)?"
// ---------------------------------------------------------------------------
export interface CookOptions {
  have: Set<number>;       // ingredient ids the user already has
  budget?: number;         // max extra money to spend on missing ingredients
  minMatch?: number;       // 0-100, minimum % of required ingredients already owned
  limit?: number;
}

export function recommendCook(recipes: EngineRecipe[], opts: CookOptions) {
  const results = recipes.map((r) => {
    const required = r.lines.filter((l) => !l.isOptional);
    const haveLines = required.filter((l) => opts.have.has(l.ingredientId));
    const missing = required.filter((l) => !opts.have.has(l.ingredientId));
    const matchPct = required.length ? Math.round((haveLines.length / required.length) * 100) : 0;
    const fullCost = round2(required.reduce((s, l) => s + (l.cost ?? 0), 0));
    const missingCost = round2(missing.reduce((s, l) => s + (l.cost ?? 0), 0));
    const priced = missing.every((l) => l.cost !== null);

    return {
      recipeId: r.id,
      name: r.name,
      category: r.category,
      imageUrl: r.imageUrl,
      servings: r.servings,
      allergens: r.allergens,
      matchPct,
      haveCount: haveLines.length,
      requiredCount: required.length,
      fullCost,
      missingCost,
      costPerServing: round2(missingCost / r.servings),
      pricesComplete: priced,
      have: haveLines.map((l) => l.name),
      missing: missing.map((l) => ({ ingredientId: l.ingredientId, name: l.name, quantity: l.quantity, unit: l.unit, cost: l.cost })),
      withinBudget: opts.budget === undefined ? true : missingCost <= opts.budget,
    };
  });

  return results
    .filter((r) => r.withinBudget && r.matchPct >= (opts.minMatch ?? 0))
    // Rank: highest match first, then cheapest to complete, then name
    .sort((a, b) => b.matchPct - a.matchPct || a.missingCost - b.missingCost || a.name.localeCompare(b.name))
    .slice(0, opts.limit ?? 20);
}

// ---------------------------------------------------------------------------
// BUY: "what can I buy from nearby merchants within my budget?"
// ---------------------------------------------------------------------------
export interface BuyOptions {
  budget: number;
  people: number;
  limit?: number;
  homeCostByRecipe?: Map<number, number>; // recipeId → cost to cook for `people`
}

/** Orders needed so that `people` are fed by an item that serves `servings`. */
export const ordersNeeded = (people: number, servings: number) => Math.ceil(people / Math.max(1, servings));

export function recommendBuy(items: EngineMenuItem[], opts: BuyOptions) {
  return items
    .map((i) => {
      const orders = ordersNeeded(opts.people, i.servings);
      const total = round2(orders * i.price);
      const homeCost = i.recipeId ? opts.homeCostByRecipe?.get(i.recipeId) ?? null : null;
      return {
        menuItemId: i.id,
        name: i.name,
        merchant: i.merchant,
        allergens: i.allergens,
        isLimited: i.isLimited,
        unitPrice: i.price,
        servingsPerOrder: i.servings,
        orders,
        total,
        perPerson: round2(total / opts.people),
        remainingBudget: round2(opts.budget - total),
        recipeId: i.recipeId,
        homeCookCost: homeCost,
        cheaperToCookBy: homeCost !== null ? round2(total - homeCost) : null,
      };
    })
    .filter((r) => r.total <= opts.budget)
    // Rank: cheapest total first, then name
    .sort((a, b) => a.total - b.total || a.name.localeCompare(b.name))
    .slice(0, opts.limit ?? 20);
}

// ---------------------------------------------------------------------------
// COMPARE: cook a recipe at home vs. buy it from merchants
// ---------------------------------------------------------------------------
export function compare(recipe: EngineRecipe, have: Set<number>, items: EngineMenuItem[], people: number) {
  const required = recipe.lines.filter((l) => !l.isOptional);
  const toBuy = required.filter((l) => !have.has(l.ingredientId));
  const cookCost = round2(toBuy.reduce((s, l) => s + (l.cost ?? 0), 0));
  const fullCookCost = round2(required.reduce((s, l) => s + (l.cost ?? 0), 0));

  const buyOptions = items
    .map((i) => {
      const orders = ordersNeeded(people, i.servings);
      const total = round2(orders * i.price);
      return { menuItemId: i.id, name: i.name, merchant: i.merchant, allergens: i.allergens, isLimited: i.isLimited, unitPrice: i.price, orders, total, perPerson: round2(total / people) };
    })
    .sort((a, b) => a.total - b.total);

  const cheapestBuy = buyOptions[0] ?? null;
  let verdict: 'cook' | 'buy' | 'cook_only' = 'cook_only';
  let savings: number | null = null;
  let savingsPct: number | null = null;
  if (cheapestBuy) {
    verdict = cookCost <= cheapestBuy.total ? 'cook' : 'buy';
    savings = round2(Math.abs(cheapestBuy.total - cookCost));
    const higher = Math.max(cheapestBuy.total, cookCost);
    savingsPct = higher > 0 ? Math.round((savings / higher) * 100) : 0;
  }

  return {
    recipe: { id: recipe.id, name: recipe.name, servings: people, allergens: recipe.allergens },
    cook: {
      total: cookCost,
      fullTotal: fullCookCost,
      perPerson: round2(cookCost / people),
      pricesComplete: required.every((l) => l.cost !== null),
      lines: required.map((l) => ({ ...l, alreadyHave: have.has(l.ingredientId) })),
    },
    buy: { cheapest: cheapestBuy, options: buyOptions },
    verdict,
    savings,
    savingsPct,
  };
}
