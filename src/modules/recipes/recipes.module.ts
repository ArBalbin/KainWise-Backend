import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module,
  NotFoundException, Param, ParseIntPipe, Post, Put, Query,
} from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize, IsArray, IsBoolean, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional,
  IsPositive, IsString, IsUrl, MaxLength, Min, ValidateNested,
} from 'class-validator';
import { DataSource, In, Repository } from 'typeorm';
import { AuthUser, ClientIp, CurrentUser, Public, Roles } from '../../common/auth';
import { ALLERGENS, Allergen, MealType, Tag, Unit, UNITS } from '../../common/constants';
import { AllergensField, MealTypesField, NutritionDto, TagsField } from '../../common/food-meta.dto';
import { round2 } from '../../common/units';
import { Ingredient, Recipe, RecipeIngredient } from '../../entities';
import { ActivityService } from '../activity/activity.module';
import { IngredientsModule, LineCost, PricingService } from '../ingredients/ingredients.module';

// ---------- DTOs ----------
export class RecipeIngredientDto {
  @Type(() => Number) @IsInt() @IsPositive() ingredientId: number;
  @Type(() => Number) @IsNumber() @IsPositive({ message: 'quantity must be greater than 0' }) quantity: number;
  @IsIn(UNITS, { message: `unit must be one of: ${UNITS.join(', ')}` }) unit: Unit;
  @IsOptional() @IsBoolean() isOptional?: boolean;
}

export class CreateRecipeDto {
  @IsString() @IsNotEmpty() @MaxLength(150) name: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() @MaxLength(50) category?: string;
  @Type(() => Number) @IsInt() @Min(1) servings: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) prepTimeMin?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) cookTimeMin?: number;
  /** Accepts an array of steps or a single string. Stored newline-separated. */
  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value.join('\n') : value))
  @IsString()
  instructions?: string;
  @IsOptional() @IsUrl() imageUrl?: string;
  @IsOptional() @Transform(({ value }) => (typeof value === 'string' ? value.trim().toLowerCase() : value))
  @IsString() @MaxLength(20) difficulty?: string;
  @TagsField() tags?: Tag[];
  @MealTypesField() mealTypes?: MealType[];
  @IsOptional() @ValidateNested() @Type(() => NutritionDto) nutrition?: NutritionDto | null;
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => RecipeIngredientDto)
  ingredients: RecipeIngredientDto[];
}

export class UpdateRecipeDto extends PartialType(CreateRecipeDto) {}

class RecipeQueryDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) maxCost?: number;
  @IsOptional() @IsString() location?: string;
  /** Hide recipes containing any of these, e.g. ?excludeAllergens=fish,dairy */
  @AllergensField() excludeAllergens?: Allergen[];
  @TagsField() tags?: Tag[];          // must have ALL of these, e.g. ?tags=no-pork,high-protein
  @MealTypesField() mealType?: MealType[]; // any of these, e.g. ?mealType=breakfast
  @IsOptional() @IsString() difficulty?: string;
}

/** Recipe allergens = union of its ingredients' allergens (optional ingredients included, for safety). */
export function recipeAllergens(r: Recipe): Allergen[] {
  const set = new Set<Allergen>();
  r.ingredients?.forEach((ri) => ri.ingredient?.allergens?.forEach((a) => set.add(a)));
  return ALLERGENS.filter((a) => set.has(a));
}

// ---------- Costing ----------
export interface RecipeCost {
  total: number;            // required ingredients only
  totalWithOptional: number;
  perServing: number;
  complete: boolean;        // false if any required ingredient has no usable price
  lines: LineCost[];
}

// ---------- Service ----------
@Injectable()
export class RecipesService {
  constructor(
    @InjectRepository(Recipe) private repo: Repository<Recipe>,
    @InjectRepository(Ingredient) private ingredients: Repository<Ingredient>,
    private pricing: PricingService,
    private activity: ActivityService,
    private dataSource: DataSource,
  ) {}

  /** Load recipes with ingredients. */
  async loadAll(ids?: number[]): Promise<Recipe[]> {
    return this.repo.find({
      where: ids ? { id: In(ids) } : {},
      relations: { ingredients: { ingredient: true } },
      order: { name: 'ASC' },
    });
  }

  /** Cost a recipe for `servings` (defaults to the recipe's own servings). */
  async cost(recipes: Recipe[], location?: string, servings?: number): Promise<Map<number, RecipeCost>> {
    const ingIds = [...new Set(recipes.flatMap((r) => r.ingredients.map((i) => i.ingredientId)))];
    const prices = await this.pricing.currentPrices(ingIds, location);
    const out = new Map<number, RecipeCost>();
    for (const r of recipes) {
      const scale = servings ? servings / r.servings : 1;
      const lines = r.ingredients.map((ri) => this.pricing.lineCost(ri, prices.get(ri.ingredientId), scale));
      const required = lines.filter((l) => !l.isOptional);
      const total = round2(required.reduce((s, l) => s + (l.cost ?? 0), 0));
      const totalWithOptional = round2(lines.reduce((s, l) => s + (l.cost ?? 0), 0));
      out.set(r.id, {
        total,
        totalWithOptional,
        perServing: round2(total / (servings ?? r.servings)),
        complete: required.every((l) => l.cost !== null),
        lines,
      });
    }
    return out;
  }

  private present(r: Recipe, c: RecipeCost | undefined, withLines: boolean) {
    const { ingredients, ...rest } = r;
    const allergensById = new Map(ingredients.map((i) => [i.ingredientId, i.ingredient?.allergens ?? []]));
    return {
      ...rest,
      allergens: recipeAllergens(r),
      instructions: r.instructions ? r.instructions.split('\n').filter(Boolean) : [],
      ingredients: withLines
        ? c?.lines.map((l) => ({ ...l, allergens: allergensById.get(l.ingredientId) ?? [] }))
        : ingredients.map((i) => ({ ingredientId: i.ingredientId, name: i.ingredient?.name, quantity: i.quantity, unit: i.unit, isOptional: i.isOptional, allergens: i.ingredient?.allergens ?? [] })),
      estimatedCost: c ? { total: c.total, totalWithOptional: c.totalWithOptional, perServing: c.perServing, complete: c.complete } : null,
    };
  }

  async list(q: RecipeQueryDto) {
    let recipes = await this.loadAll();
    if (q.search) {
      const s = q.search.toLowerCase();
      recipes = recipes.filter((r) => r.name.toLowerCase().includes(s) || r.description?.toLowerCase().includes(s));
    }
    if (q.category) recipes = recipes.filter((r) => r.category === q.category);
    if (q.excludeAllergens?.length) {
      const bad = new Set(q.excludeAllergens);
      recipes = recipes.filter((r) => !recipeAllergens(r).some((a) => bad.has(a)));
    }
    if (q.tags?.length) recipes = recipes.filter((r) => q.tags!.every((t) => r.tags.includes(t)));
    if (q.mealType?.length) recipes = recipes.filter((r) => q.mealType!.some((m) => r.mealTypes.includes(m)));
    if (q.difficulty) recipes = recipes.filter((r) => r.difficulty === q.difficulty!.toLowerCase());
    const costs = await this.cost(recipes, q.location);
    let result = recipes.map((r) => this.present(r, costs.get(r.id), false));
    if (q.maxCost !== undefined) result = result.filter((r) => (r.estimatedCost?.total ?? Infinity) <= q.maxCost!);
    return result;
  }

  async findOne(id: number, location?: string, servings?: number) {
    const [r] = await this.loadAll([id]);
    if (!r) throw new NotFoundException('Recipe not found');
    const costs = await this.cost([r], location, servings);
    return this.present(r, costs.get(r.id), true);
  }

  private async assertIngredientsExist(list: RecipeIngredientDto[]) {
    const ids = list.map((i) => i.ingredientId);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Duplicate ingredient in recipe');
    const found = await this.ingredients.countBy({ id: In(ids) });
    if (found !== ids.length) throw new BadRequestException('One or more ingredientId values do not exist');
  }

  async create(dto: CreateRecipeDto, actor: AuthUser, ip: string | null) {
    await this.assertIngredientsExist(dto.ingredients);
    const id = await this.dataSource.transaction(async (em) => {
      const { ingredients, ...fields } = dto;
      const recipe = await em.save(em.create(Recipe, { ...fields, createdBy: actor.id }));
      await em.save(
        ingredients.map((i) =>
          em.create(RecipeIngredient, { ...i, recipeId: recipe.id, isOptional: i.isOptional ?? false }),
        ),
      );
      return recipe.id;
    });
    await this.activity.log(actor, 'RECIPE_CREATE', 'recipe', id, { name: dto.name }, ip);
    return this.findOne(id);
  }

  async update(id: number, dto: UpdateRecipeDto, actor: AuthUser, ip: string | null) {
    const recipe = await this.repo.findOneBy({ id });
    if (!recipe) throw new NotFoundException('Recipe not found');
    if (dto.ingredients) await this.assertIngredientsExist(dto.ingredients);
    await this.dataSource.transaction(async (em) => {
      const { ingredients, ...fields } = dto;
      if (Object.keys(fields).length) await em.update(Recipe, id, fields);
      if (ingredients) {
        await em.delete(RecipeIngredient, { recipeId: id });
        await em.save(
          ingredients.map((i) => em.create(RecipeIngredient, { ...i, recipeId: id, isOptional: i.isOptional ?? false })),
        );
      }
    });
    await this.activity.log(actor, 'RECIPE_UPDATE', 'recipe', id, { changes: Object.keys(dto) }, ip);
    return this.findOne(id);
  }

  async remove(id: number, actor: AuthUser, ip: string | null) {
    const recipe = await this.repo.findOneBy({ id });
    if (!recipe) throw new NotFoundException('Recipe not found');
    await this.repo.delete(id);
    await this.activity.log(actor, 'RECIPE_DELETE', 'recipe', id, { name: recipe.name }, ip);
  }
}

// ---------- Controller ----------
@Controller('recipes')
export class RecipesController {
  constructor(private service: RecipesService) {}

  @Public() @Get()
  list(@Query() q: RecipeQueryDto) {
    return this.service.list(q);
  }

  @Public() @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @Query('location') location?: string,
    @Query('servings') servings?: string,
  ) {
    const s = servings ? parseInt(servings, 10) : undefined;
    if (s !== undefined && (!Number.isInteger(s) || s < 1)) throw new BadRequestException('servings must be a positive integer');
    return this.service.findOne(id, location, s);
  }

  @Post() @Roles('admin')
  create(@Body() dto: CreateRecipeDto, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.create(dto, u, ip);
  }

  @Put(':id') @Roles('admin')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateRecipeDto, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.update(id, dto, u, ip);
  }

  @Delete(':id') @Roles('admin') @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.remove(id, u, ip);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Recipe, RecipeIngredient, Ingredient]), IngredientsModule],
  controllers: [RecipesController],
  providers: [RecipesService],
  exports: [RecipesService],
})
export class RecipesModule {}
