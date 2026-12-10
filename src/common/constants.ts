export const ROLES = ['user', 'merchant', 'admin'] as const;
export type Role = (typeof ROLES)[number];

export const UNITS = ['g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'pc', 'pack', 'bundle', 'can', 'clove'] as const;
export type Unit = (typeof UNITS)[number];

export const MERCHANT_STATUSES = ['pending', 'verified', 'suspended'] as const;
export type MerchantStatus = (typeof MERCHANT_STATUSES)[number];

export const FEEDBACK_TYPES = ['bug', 'suggestion', 'price_report', 'merchant_report', 'other'] as const;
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
