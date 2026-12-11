export const ROLES = ['user', 'merchant', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const UNITS = ['g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'pc', 'pack', 'bundle', 'can', 'clove'] as const;
export type Unit = (typeof UNITS)[number];

export const MERCHANT_STATUSES = ['pending', 'verified', 'suspended'] as const;
export type MerchantStatus = (typeof MERCHANT_STATUSES)[number];

export const FEEDBACK_TYPES = ['bug', 'suggestion', 'price_report', 'merchant_report', 'other'] as const;
export const FEEDBACK_TARGET_TYPES = ['recipe', 'menu', 'ingredient'] as const;
export type FeedbackTargetType = (typeof FEEDBACK_TARGET_TYPES)[number];

export const FEEDBACK_STATUSES = ['open', 'in_review', 'resolved', 'dismissed'] as const;

/** TypeORM transformer: MySQL DECIMAL comes back as string → convert to number. */
export const decimalTransformer = {
  to: (v?: number | null) => v,
  from: (v?: string | null) => (v === null || v === undefined ? null : parseFloat(v)),
};

/** Same, for TINYINT(1) booleans. */
export const boolTransformer = {
  to: (v?: boolean | null) => (v === undefined || v === null ? v : v ? 1 : 0),
  from: (v?: number | null) => (v === null || v === undefined ? v : Boolean(v)),
};

// ---------------- food metadata (values agreed with the frontend) ----------------
export const ALLERGENS = ['fish', 'shellfish', 'egg', 'soy', 'peanut', 'gluten', 'dairy'] as const;
export type Allergen = (typeof ALLERGENS)[number];

export const TAGS = ['vegetarian', 'vegan', 'pescatarian', 'no-pork', 'high-protein', 'low-calorie'] as const;
export type Tag = (typeof TAGS)[number];

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'merienda'] as const;
export type MealType = (typeof MEAL_TYPES)[number];

export const NUTRITION_KEYS = ['calories', 'protein', 'carbs', 'fat', 'fiber'] as const;
export type Nutrition = Partial<Record<(typeof NUTRITION_KEYS)[number], number>>;

/** JSON array column → always an array in API responses (NULL in DB → []). */
export const jsonArrayTransformer = {
  to: (v?: unknown[] | null) => v,
  from: (v: unknown) => (v === null || v === undefined ? [] : v),
};

/** JSON column where NULL is meaningful (menu allergens: NULL = not declared, [] = none). */
export const jsonNullableTransformer = {
  to: (v: unknown) => v,
  from: (v: unknown) => (v === undefined ? null : v),
};
