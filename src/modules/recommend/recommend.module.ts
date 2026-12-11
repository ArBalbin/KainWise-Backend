import { Body, Controller, HttpCode, Injectable, Module, NotFoundException, Post } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import {
  IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsPositive, IsString, Max, Min,
} from 'class-validator';
import { Repository } from 'typeorm';
import { AuthUser, CurrentUser, Public } from '../../common/auth';
import { Allergen } from '../../common/constants';
import { AllergensField } from '../../common/food-meta.dto';
import { MenuItem, PantryItem, Recipe } from '../../entities';
import { recipeAllergens, RecipesModule, RecipesService } from '../recipes/recipes.module';
import { compare, EngineMenuItem, EngineRecipe, recommendBuy, recommendCook } from './engine';

// ---------- DTOs ----------
export class CookDto {
  /** Ingredients the user has. If omitted and logged in, the saved pantry is used. */
  @IsOptional() @IsArray() @Type(() => Number) @IsInt({ each: true }) ingredientIds?: number[];
  @IsOptional() @IsBoolean() usePantry?: boolean;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0, { message: 'budget cannot be negative' }) budget?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) servings?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(100) minMatch?: number;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() location?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
  /** Skip recipes containing any of these allergens. */
  @AllergensField() excludeAllergens?: Allergen[];
}

export class BuyDto {
  @Type(() => Number) @IsNumber() @Min(0, { message: 'budget cannot be negative' }) budget: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) people?: number;
  @IsOptional() @IsString() barangay?: string;
  @IsOptional() @IsString() area?: string;
  @IsOptional() @IsString() location?: string; // for ingredient prices in the home-cook comparison
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit?: number;
  /** Skip items containing any of these allergens (items with undeclared allergens are skipped too). */
  @AllergensField() excludeAllergens?: Allergen[];
}

export class CompareDto {
  @Type(() => Number) @IsInt() @IsPositive() recipeId: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) servings?: number;
  @IsOptional() @IsArray() @Type(() => Number) @IsInt({ each: true }) ingredientIds?: number[];
  @IsOptional() @IsBoolean() usePantry?: boolean;
  @IsOptional() @IsString() barangay?: string;
  @IsOptional() @IsString() location?: string;
}

// ---------- Service: loads data, hands plain objects to the pure engine ----------
@Injectable()
export class RecommendService {
  constructor(
    private recipes: RecipesService,
    @InjectRepository(MenuItem) private menu: Repository<MenuItem>,
    @InjectRepository(PantryItem) private pantry: Repository<PantryItem>,
  ) {}

  private async haveSet(ids: number[] | undefined, usePantry: boolean | undefined, user?: AuthUser) {
    const set = new Set<number>(ids ?? []);
    if (user && (usePantry || ids === undefined)) {
      const rows = await this.pantry.findBy({ userId: user.id });
      rows.forEach((r) => set.add(r.ingredientId));
    }
    return set;
  }

  private async engineRecipes(recipes: Recipe[], location?: string, servings?: number): Promise<EngineRecipe[]> {
    const costs = await this.recipes.cost(recipes, location, servings);
    return recipes.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      servings: servings ?? r.servings,
      imageUrl: r.imageUrl,
      allergens: recipeAllergens(r),
      lines: costs.get(r.id)!.lines.map((l) => ({
        ingredientId: l.ingredientId, name: l.name, quantity: l.quantity, unit: l.unit, isOptional: l.isOptional, cost: l.cost,
      })),
    }));
  }

  private async liveMenu(filter: { barangay?: string; area?: string; recipeId?: number; recipeName?: string }) {
    const qb = this.menu
      .createQueryBuilder('mi')
      .innerJoinAndSelect('mi.merchant', 'm')
      .where("m.status = 'verified'")
      .andWhere('mi.isAvailable = 1');
    if (filter.barangay) qb.andWhere('m.barangay = :b', { b: filter.barangay });
    if (filter.area) qb.andWhere('m.area = :a', { a: filter.area });
    if (filter.recipeId) {
      qb.andWhere('(mi.recipeId = :rid OR mi.name LIKE :rn)', { rid: filter.recipeId, rn: `%${filter.recipeName}%` });
    }
    const rows = await qb.getMany();
    return rows.map<EngineMenuItem>((i) => ({
      id: i.id, name: i.name, price: i.price, servings: i.servings, recipeId: i.recipeId,
      allergens: i.allergens, isLimited: i.isLimited,
      merchant: { id: i.merchant.id, name: i.merchant.name, barangay: i.merchant.barangay, area: i.merchant.area },
    }));
  }

  async cook(dto: CookDto, user?: AuthUser) {
    let recipes = await this.recipes.loadAll();
    if (dto.category) recipes = recipes.filter((r) => r.category === dto.category);
    if (dto.excludeAllergens?.length) {
      const bad = new Set<string>(dto.excludeAllergens);
      recipes = recipes.filter((r) => !recipeAllergens(r).some((a) => bad.has(a)));
    }
    const have = await this.haveSet(dto.ingredientIds, dto.usePantry, user);
    const er = await this.engineRecipes(recipes, dto.location, dto.servings);
    const results = recommendCook(er, { have, budget: dto.budget, minMatch: dto.minMatch, limit: dto.limit });
    return { count: results.length, haveIngredientIds: [...have], results };
  }

  async buy(dto: BuyDto) {
    const people = dto.people ?? 1;
    let items = await this.liveMenu({ barangay: dto.barangay, area: dto.area });
    if (dto.excludeAllergens?.length) {
      const bad = new Set<string>(dto.excludeAllergens);
      items = items.filter((i) => i.allergens !== null && !i.allergens.some((a) => bad.has(a)));
    }
    const recipeIds = [...new Set(items.map((i) => i.recipeId).filter((x): x is number => !!x))];
    const homeCostByRecipe = new Map<number, number>();
    if (recipeIds.length) {
      const recipes = await this.recipes.loadAll(recipeIds);
      const costs = await this.recipes.cost(recipes, dto.location, people);
      costs.forEach((c, id) => homeCostByRecipe.set(id, c.total));
    }
    const results = recommendBuy(items, { budget: dto.budget, people, limit: dto.limit, homeCostByRecipe });
    return { count: results.length, budget: dto.budget, people, results };
  }

  async compare(dto: CompareDto, user?: AuthUser) {
    const [recipe] = await this.recipes.loadAll([dto.recipeId]);
    if (!recipe) throw new NotFoundException('Recipe not found');
    const people = dto.servings ?? recipe.servings;
    const have = dto.ingredientIds || dto.usePantry ? await this.haveSet(dto.ingredientIds, dto.usePantry, user) : new Set<number>();
    const [er] = await this.engineRecipes([recipe], dto.location, people);
    const items = await this.liveMenu({ barangay: dto.barangay, recipeId: recipe.id, recipeName: recipe.name });
    return compare(er, have, items, people);
  }
}

// ---------- Controller ----------
@Controller()
export class RecommendController {
  constructor(private service: RecommendService) {}

  @Public() @Post('recommend/cook') @HttpCode(200)
  cook(@Body() dto: CookDto, @CurrentUser() u?: AuthUser) {
    return this.service.cook(dto, u);
  }

  @Public() @Post('recommend/buy') @HttpCode(200)
  buy(@Body() dto: BuyDto) {
    return this.service.buy(dto);
  }

  @Public() @Post('compare') @HttpCode(200)
  compare(@Body() dto: CompareDto, @CurrentUser() u?: AuthUser) {
    return this.service.compare(dto, u);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([MenuItem, PantryItem]), RecipesModule],
  controllers: [RecommendController],
  providers: [RecommendService],
})
export class RecommendModule {}
