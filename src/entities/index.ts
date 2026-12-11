import {
  Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany,
  PrimaryColumn, PrimaryGeneratedColumn, UpdateDateColumn,
} from 'typeorm';
import {
  Allergen, jsonArrayTransformer, jsonNullableTransformer, MealType, Nutrition, Tag,
  boolTransformer, decimalTransformer, FEEDBACK_STATUSES, FEEDBACK_TARGET_TYPES, FeedbackTargetType, FEEDBACK_TYPES,
  MERCHANT_STATUSES, MerchantStatus, Role, ROLES, Unit, UNITS,
} from '../common/constants';

// ---------------- users ----------------
@Entity('users')
export class User {
  @PrimaryGeneratedColumn({ unsigned: true }) id: number;
  @Column({ length: 100 }) name: string;
  @Column({ length: 150, unique: true }) email: string;
  @Column({ name: 'password_hash', select: false }) passwordHash: string;
  @Column({ type: 'enum', enum: ROLES, default: 'user' }) role: Role;
  @Column({ name: 'is_active', type: 'tinyint', default: 1, transformer: boolTransformer }) isActive: boolean;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}

// ---------------- ingredients ----------------
@Entity('ingredients')
export class Ingredient {
  @PrimaryGeneratedColumn({ unsigned: true }) id: number;
  @Column({ length: 100, unique: true }) name: string;
  @Column({ type: 'varchar', length: 50, nullable: true }) category: string | null;
  @Column({ name: 'default_unit', type: 'enum', enum: UNITS }) defaultUnit: Unit;
  @Column({ type: 'json', nullable: true, transformer: jsonArrayTransformer }) allergens: Allergen[];
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
  @OneToMany(() => IngredientPrice, (p) => p.ingredient) prices: IngredientPrice[];
}

@Entity('ingredient_prices')
export class IngredientPrice {
  @PrimaryGeneratedColumn({ unsigned: true }) id: number;
  @Column({ name: 'ingredient_id', unsigned: true }) ingredientId: number;
  @ManyToOne(() => Ingredient, (i) => i.prices, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ingredient_id' }) ingredient: Ingredient;
  @Column({ type: 'decimal', precision: 10, scale: 2, transformer: decimalTransformer }) price: number;
  @Column({ type: 'enum', enum: UNITS }) unit: Unit;
  @Column({ length: 100, default: 'manual' }) source: string;
  @Column({ type: 'varchar', length: 100, nullable: true }) location: string | null;
  @Column({ name: 'updated_by', type: 'int', nullable: true, unsigned: true }) updatedBy: number | null;
  @CreateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}

// ---------------- recipes ----------------
@Entity('recipes')
export class Recipe {
  @PrimaryGeneratedColumn({ unsigned: true }) id: number;
  @Column({ length: 150 }) name: string;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'varchar', length: 50, nullable: true }) category: string | null;
  @Column({ unsigned: true, default: 1 }) servings: number;
  @Column({ name: 'prep_time_min', type: 'int', nullable: true, unsigned: true }) prepTimeMin: number | null;
  @Column({ name: 'cook_time_min', type: 'int', nullable: true, unsigned: true }) cookTimeMin: number | null;
  @Column({ type: 'text', nullable: true }) instructions: string | null;
  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true }) imageUrl: string | null;
  @Column({ type: 'varchar', length: 20, nullable: true }) difficulty: string | null;
  @Column({ type: 'json', nullable: true, transformer: jsonArrayTransformer }) tags: Tag[];
  @Column({ name: 'meal_types', type: 'json', nullable: true, transformer: jsonArrayTransformer }) mealTypes: MealType[];
  @Column({ type: 'json', nullable: true, transformer: jsonNullableTransformer }) nutrition: Nutrition | null;
  @Column({ name: 'created_by', type: 'int', nullable: true, unsigned: true }) createdBy: number | null;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
  @OneToMany(() => RecipeIngredient, (ri) => ri.recipe, { cascade: true }) ingredients: RecipeIngredient[];
}

@Entity('recipe_ingredients')
export class RecipeIngredient {
  @PrimaryColumn({ name: 'recipe_id', unsigned: true }) recipeId: number;
  @PrimaryColumn({ name: 'ingredient_id', unsigned: true }) ingredientId: number;
  @ManyToOne(() => Recipe, (r) => r.ingredients, { onDelete: 'CASCADE', orphanedRowAction: 'delete' })
  @JoinColumn({ name: 'recipe_id' }) recipe: Recipe;
  @ManyToOne(() => Ingredient, { eager: true })
  @JoinColumn({ name: 'ingredient_id' }) ingredient: Ingredient;
  @Column({ type: 'decimal', precision: 10, scale: 3, transformer: decimalTransformer }) quantity: number;
  @Column({ type: 'enum', enum: UNITS }) unit: Unit;
  @Column({ name: 'is_optional', type: 'tinyint', default: 0, transformer: boolTransformer }) isOptional: boolean;
}

// ---------------- merchants ----------------
@Entity('merchants')
export class Merchant {
  @PrimaryGeneratedColumn({ unsigned: true }) id: number;
  @Column({ name: 'owner_id', type: 'int', nullable: true, unsigned: true }) ownerId: number | null;
  @ManyToOne(() => User, { onDelete: 'SET NULL' })
  @JoinColumn({ name: 'owner_id' }) owner: User;
  @Column({ length: 150 }) name: string;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'varchar', length: 100, nullable: true }) area: string | null;
  @Column({ type: 'varchar', length: 100, nullable: true }) barangay: string | null;
  @Column({ type: 'varchar', length: 255, nullable: true }) address: string | null;
  @Column({ type: 'varchar', length: 50, nullable: true }) contact: string | null;
  @Column({ type: 'varchar', length: 120, nullable: true }) hours: string | null;
  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true, transformer: decimalTransformer }) latitude: number | null;
  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true, transformer: decimalTransformer }) longitude: number | null;
  @Column({ type: 'enum', enum: MERCHANT_STATUSES, default: 'pending' }) status: MerchantStatus;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
  @OneToMany(() => MenuItem, (m) => m.merchant) menuItems: MenuItem[];
}

@Entity('menu_items')
export class MenuItem {
  @PrimaryGeneratedColumn({ unsigned: true }) id: number;
  @Column({ name: 'merchant_id', unsigned: true }) merchantId: number;
  @ManyToOne(() => Merchant, (m) => m.menuItems, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'merchant_id' }) merchant: Merchant;
  @Column({ name: 'recipe_id', type: 'int', nullable: true, unsigned: true }) recipeId: number | null;
  @Column({ length: 150 }) name: string;
  @Column({ type: 'text', nullable: true }) description: string | null;
  @Column({ type: 'decimal', precision: 10, scale: 2, transformer: decimalTransformer }) price: number;
  @Column({ unsigned: true, default: 1 }) servings: number;
  @Column({ name: 'is_available', type: 'tinyint', default: 1, transformer: boolTransformer }) isAvailable: boolean;
  @Column({ name: 'is_limited', type: 'tinyint', default: 0, transformer: boolTransformer }) isLimited: boolean;
  @Column({ name: 'image_url', type: 'varchar', length: 500, nullable: true }) imageUrl: string | null;
  /** null = merchant hasn't declared allergens yet; [] = declared allergen-free. */
  @Column({ type: 'json', nullable: true, transformer: jsonNullableTransformer }) allergens: Allergen[] | null;
  @Column({ type: 'json', nullable: true, transformer: jsonArrayTransformer }) tags: Tag[];
  @Column({ name: 'meal_types', type: 'json', nullable: true, transformer: jsonArrayTransformer }) mealTypes: MealType[];
  @Column({ type: 'json', nullable: true, transformer: jsonNullableTransformer }) nutrition: Nutrition | null;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}

// ---------------- favorites / pantry ----------------
@Entity('favorites')
export class Favorite {
  @PrimaryGeneratedColumn({ unsigned: true }) id: number;
  @Column({ name: 'user_id', unsigned: true }) userId: number;
  @Column({ name: 'recipe_id', type: 'int', nullable: true, unsigned: true }) recipeId: number | null;
  @ManyToOne(() => Recipe, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'recipe_id' }) recipe: Recipe | null;
  @Column({ name: 'menu_item_id', type: 'int', nullable: true, unsigned: true }) menuItemId: number | null;
  @ManyToOne(() => MenuItem, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'menu_item_id' }) menuItem: MenuItem | null;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}

@Entity('pantry')
export class PantryItem {
  @PrimaryGeneratedColumn({ unsigned: true }) id: number;
  @Column({ name: 'user_id', unsigned: true }) userId: number;
  @Column({ name: 'ingredient_id', unsigned: true }) ingredientId: number;
  @ManyToOne(() => Ingredient, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'ingredient_id' }) ingredient: Ingredient;
  @Column({ type: 'decimal', precision: 10, scale: 3, nullable: true, transformer: decimalTransformer }) quantity: number | null;
  @Column({ type: 'enum', enum: UNITS, nullable: true }) unit: Unit | null;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}

// ---------------- feedback / activity ----------------
@Entity('feedback')
export class Feedback {
  @PrimaryGeneratedColumn({ unsigned: true }) id: number;
  @Column({ name: 'user_id', type: 'int', nullable: true, unsigned: true }) userId: number | null;
  @ManyToOne(() => User, { onDelete: 'SET NULL' }) @JoinColumn({ name: 'user_id' }) user: User | null;
  @Column({ type: 'enum', enum: FEEDBACK_TYPES, default: 'other' }) type: string;
  @Column({ length: 150 }) subject: string;
  @Column({ type: 'text' }) message: string;
  @Column({ type: 'tinyint', unsigned: true, nullable: true }) rating: number | null;
  @Column({ name: 'target_type', type: 'enum', enum: FEEDBACK_TARGET_TYPES, nullable: true }) targetType: FeedbackTargetType | null;
  @Column({ name: 'target_id', type: 'int', unsigned: true, nullable: true }) targetId: number | null;
  @Column({ type: 'enum', enum: FEEDBACK_STATUSES, default: 'open' }) status: string;
  @Column({ name: 'admin_response', type: 'text', nullable: true }) adminResponse: string | null;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at' }) updatedAt: Date;
}

@Entity('activity_log')
export class ActivityLog {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true }) id: string;
  @Column({ name: 'actor_id', type: 'int', nullable: true, unsigned: true }) actorId: number | null;
  @ManyToOne(() => User, { onDelete: 'SET NULL' }) @JoinColumn({ name: 'actor_id' }) actor: User | null;
  @Column({ name: 'actor_role', type: 'enum', enum: ROLES }) actorRole: Role;
  @Column({ length: 60 }) action: string;
  @Column({ name: 'entity_type', length: 40 }) entityType: string;
  @Column({ name: 'entity_id', type: 'int', nullable: true, unsigned: true }) entityId: number | null;
  @Column({ type: 'json', nullable: true }) details: Record<string, unknown> | null;
  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true }) ipAddress: string | null;
  @CreateDateColumn({ name: 'created_at' }) createdAt: Date;
}

export const ENTITIES = [
  User, Ingredient, IngredientPrice, Recipe, RecipeIngredient, Merchant,
  MenuItem, Favorite, PantryItem, Feedback, ActivityLog,
];
