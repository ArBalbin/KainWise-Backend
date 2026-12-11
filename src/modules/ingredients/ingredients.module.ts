import {
  Body, Controller, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Post, Put, Query,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import {
  IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min,
} from 'class-validator';
import { In, Repository } from 'typeorm';
import { AuthUser, ClientIp, CurrentUser, Public, Roles } from '../../common/auth';
import { Allergen, Unit, UNITS } from '../../common/constants';
import { AllergensField } from '../../common/food-meta.dto';
import { convert, round2 } from '../../common/units';
import { ActivityService } from '../activity/activity.module';
import { Ingredient, IngredientPrice, RecipeIngredient } from '../../entities';

// ---------- DTOs ----------
export class UpdatePriceDto {
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0, { message: 'price cannot be negative' }) price: number;
  @IsOptional() @IsIn(UNITS) unit?: Unit;
  @IsOptional() @IsString() @MaxLength(100) source?: string;
  @IsOptional() @IsString() @MaxLength(100) location?: string;
}

export class CreateIngredientDto {
  @IsString() @IsNotEmpty() @MaxLength(100) name: string;
  @IsOptional() @IsString() @MaxLength(50) category?: string;
  @IsIn(UNITS) defaultUnit: Unit;
  /** fish, shellfish, egg, soy, peanut, gluten, dairy */
  @AllergensField() allergens?: Allergen[];
  @IsOptional() @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0) price?: number;
  @IsOptional() @IsString() @MaxLength(100) source?: string;
  @IsOptional() @IsString() @MaxLength(100) location?: string;
}

export class UpdateIngredientDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(100) name?: string;
  @IsOptional() @IsString() @MaxLength(50) category?: string;
  @IsOptional() @IsIn(UNITS) defaultUnit?: Unit;
  @AllergensField() allergens?: Allergen[];
}

class IngredientQueryDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() location?: string;
}

// ---------- Pricing (shared with recipes + engine) ----------
export interface LineCost {
  ingredientId: number;
  name: string;
  quantity: number;
  unit: Unit;
  isOptional: boolean;
  unitPrice: number | null;
  priceUnit: Unit | null;
  cost: number | null; // null = no price or unit mismatch
  priceSource: string | null;
  priceUpdatedAt: Date | null;
}

@Injectable()
export class PricingService {
  constructor(@InjectRepository(IngredientPrice) private prices: Repository<IngredientPrice>) {}

  /**
   * Latest price per ingredient. If `location` is given, the latest price from that
   * location wins; otherwise falls back to the latest price from anywhere.
   */
  async currentPrices(ingredientIds?: number[], location?: string): Promise<Map<number, IngredientPrice>> {
    if (ingredientIds && ingredientIds.length === 0) return new Map();
    const rows = await this.prices.find({
      where: ingredientIds ? { ingredientId: In(ingredientIds) } : {},
      order: { updatedAt: 'DESC', id: 'DESC' },
    });
    const map = new Map<number, IngredientPrice>();
    const loc = location?.toLowerCase();
    for (const r of rows) {
      const existing = map.get(r.ingredientId);
      if (!existing) map.set(r.ingredientId, r);
      else if (loc && existing.location?.toLowerCase() !== loc && r.location?.toLowerCase() === loc) {
        map.set(r.ingredientId, r);
      }
    }
    return map;
  }

  /** Cost one recipe line: quantity (recipe unit) × price (price unit), converting units. */
  lineCost(ri: RecipeIngredient, price: IngredientPrice | undefined, scale = 1): LineCost {
    const qty = ri.quantity * scale;
    let cost: number | null = null;
    if (price) {
      const qtyInPriceUnit = convert(qty, ri.unit, price.unit);
      if (qtyInPriceUnit !== null) cost = round2(qtyInPriceUnit * price.price);
    }
    return {
      ingredientId: ri.ingredientId,
      name: ri.ingredient?.name,
      quantity: round2(qty),
      unit: ri.unit,
      isOptional: ri.isOptional,
      unitPrice: price?.price ?? null,
      priceUnit: price?.unit ?? null,
      cost,
      priceSource: price?.source ?? null,
      priceUpdatedAt: price?.updatedAt ?? null,
    };
  }
}

// ---------- Service ----------
@Injectable()
export class IngredientsService {
  constructor(
    @InjectRepository(Ingredient) private repo: Repository<Ingredient>,
    @InjectRepository(IngredientPrice) private priceRepo: Repository<IngredientPrice>,
    private pricing: PricingService,
    private activity: ActivityService,
  ) {}

  async list(q: IngredientQueryDto) {
    const qb = this.repo.createQueryBuilder('i').orderBy('i.name', 'ASC');
    if (q.search) qb.andWhere('i.name LIKE :s', { s: `%${q.search}%` });
    if (q.category) qb.andWhere('i.category = :c', { c: q.category });
    const items = await qb.getMany();
    const prices = await this.pricing.currentPrices(items.map((i) => i.id), q.location);
    return items.map((i) => ({ ...i, currentPrice: prices.get(i.id) ?? null }));
  }

  async findOne(id: number) {
    const ing = await this.repo.findOneBy({ id });
    if (!ing) throw new NotFoundException('Ingredient not found');
    const history = await this.priceRepo.find({
      where: { ingredientId: id },
      order: { updatedAt: 'DESC', id: 'DESC' },
      take: 30,
    });
    return { ...ing, currentPrice: history[0] ?? null, priceHistory: history };
  }

  async create(dto: CreateIngredientDto, actor: AuthUser, ip: string | null) {
    const ing = await this.repo.save(
      this.repo.create({
        name: dto.name.trim(), category: dto.category ?? null, defaultUnit: dto.defaultUnit,
        allergens: dto.allergens ?? [],
      }),
    );
    if (dto.price !== undefined) {
      await this.priceRepo.save(
        this.priceRepo.create({
          ingredientId: ing.id,
          price: dto.price,
          unit: dto.defaultUnit,
          source: dto.source ?? 'admin',
          location: dto.location ?? null,
          updatedBy: actor.id,
        }),
      );
    }
    await this.activity.log(actor, 'INGREDIENT_CREATE', 'ingredient', ing.id, { name: ing.name, price: dto.price, allergens: ing.allergens }, ip);
    return this.findOne(ing.id);
  }

  async update(id: number, dto: UpdateIngredientDto, actor: AuthUser, ip: string | null) {
    const ing = await this.repo.findOneBy({ id });
    if (!ing) throw new NotFoundException('Ingredient not found');
    await this.repo.update(id, dto as Partial<Ingredient>);
    await this.activity.log(actor, 'INGREDIENT_UPDATE', 'ingredient', id, { name: ing.name, from: { allergens: ing.allergens }, changes: dto }, ip);
    return this.findOne(id);
  }

  async updatePrice(id: number, dto: UpdatePriceDto, actor: AuthUser, ip: string | null) {
    const ing = await this.repo.findOneBy({ id });
    if (!ing) throw new NotFoundException('Ingredient not found');
    const old = (await this.pricing.currentPrices([id])).get(id);
    const row = await this.priceRepo.save(
      this.priceRepo.create({
        ingredientId: id,
        price: dto.price,
        unit: dto.unit ?? ing.defaultUnit,
        source: dto.source ?? 'admin',
        location: dto.location ?? old?.location ?? null,
        updatedBy: actor.id,
      }),
    );
    await this.activity.log(
      actor, 'INGREDIENT_PRICE_UPDATE', 'ingredient', id,
      { name: ing.name, oldPrice: old?.price ?? null, newPrice: row.price, unit: row.unit, source: row.source },
      ip,
    );
    return { ...ing, currentPrice: row };
  }
}

// ---------- Controller ----------
@Controller('ingredients')
export class IngredientsController {
  constructor(private service: IngredientsService) {}

  @Public() @Get()
  list(@Query() q: IngredientQueryDto) {
    return this.service.list(q);
  }

  @Public() @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOne(id);
  }

  @Post() @Roles('admin')
  create(@Body() dto: CreateIngredientDto, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.create(dto, u, ip);
  }

  @Put(':id') @Roles('admin')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateIngredientDto, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.update(id, dto, u, ip);
  }

  @Put(':id/price') @Roles('admin')
  updatePrice(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdatePriceDto,
    @CurrentUser() u: AuthUser,
    @ClientIp() ip: string | null,
  ) {
    return this.service.updatePrice(id, dto, u, ip);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Ingredient, IngredientPrice])],
  controllers: [IngredientsController],
  providers: [IngredientsService, PricingService],
  exports: [PricingService],
})
export class IngredientsModule {}
