import {
  BadRequestException, Body, Controller, Delete, ForbiddenException, Get, HttpCode, Injectable,
  Module, NotFoundException, Param, ParseIntPipe, Post, Put, Query,
} from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean, IsIn, IsInt, ValidateNested, IsLatitude, IsLongitude, IsNotEmpty, IsNumber, IsOptional,
  IsPositive, IsString, IsUrl, MaxLength, Min,
} from 'class-validator';
import { Repository } from 'typeorm';
import { AuthUser, ClientIp, CurrentUser, Public, Roles } from '../../common/auth';
import { Allergen, MealType, MERCHANT_STATUSES, MerchantStatus, Tag } from '../../common/constants';
import { AllergensField, MealTypesField, NutritionDto, TagsField } from '../../common/food-meta.dto';
import { MenuItem, Merchant, Recipe } from '../../entities';
import { ActivityService } from '../activity/activity.module';

// =============== DTOs ===============
export class UpdateMerchantDto {
  @IsOptional() @IsString() @IsNotEmpty() @MaxLength(150) name?: string;
  @IsOptional() @IsString() description?: string;
  @IsOptional() @IsString() @MaxLength(100) area?: string;
  @IsOptional() @IsString() @MaxLength(100) barangay?: string;
  @IsOptional() @IsString() @MaxLength(255) address?: string;
  @IsOptional() @IsString() @MaxLength(50) contact?: string;
  /** Free text, e.g. "6:00 AM - 8:00 PM" */
  @IsOptional() @IsString() @MaxLength(120) hours?: string | null;
  @IsOptional() @Type(() => Number) @IsLatitude() latitude?: number;
  @IsOptional() @Type(() => Number) @IsLongitude() longitude?: number;
}

export class UpdateMerchantStatusDto {
  @IsIn(MERCHANT_STATUSES) status: MerchantStatus;
  @IsOptional() @IsString() @MaxLength(500) reason?: string;
}

class MerchantQueryDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() area?: string;
  @IsOptional() @IsString() barangay?: string;
  /** Admin only; everyone else always gets verified merchants. */
  @IsOptional() @IsIn(MERCHANT_STATUSES) status?: MerchantStatus;
}

export class CreateMenuItemDto {
  /** Required for admins; merchants always post to their own store. */
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() merchantId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() recipeId?: number | null;
  @IsString() @IsNotEmpty() @MaxLength(150) name: string;
  @IsOptional() @IsString() description?: string;
  @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0, { message: 'price cannot be negative' }) price: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) servings?: number;
  @IsOptional() @IsBoolean() isAvailable?: boolean;
  /** Limited / special item. Default false. */
  @IsOptional() @IsBoolean() isLimited?: boolean;
  @IsOptional() @IsUrl() imageUrl?: string;
  /** null or omitted = not declared yet; [] = declared allergen-free. */
  @AllergensField() allergens?: Allergen[] | null;
  @TagsField() tags?: Tag[];
  @MealTypesField() mealTypes?: MealType[];
  @IsOptional() @ValidateNested() @Type(() => NutritionDto) nutrition?: NutritionDto | null;
}

export class UpdateMenuItemDto extends PartialType(CreateMenuItemDto) {}

class MenuQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() merchantId?: number;
  @IsOptional() @Type(() => Number) @IsInt() recipeId?: number;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() barangay?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) maxPrice?: number;
  /** Hide items containing any of these. Items with undeclared allergens are hidden too (safety). */
  @AllergensField() excludeAllergens?: Allergen[];
  @TagsField() tags?: Tag[];
  @MealTypesField() mealType?: MealType[];
  @IsOptional() @Transform(({ value }) => value === true || value === 'true') @IsBoolean() isLimited?: boolean;
  /** Optional: available=true hides sold-out items, available=false shows only sold-out. */
  @IsOptional() @Transform(({ value }) => value === true || value === 'true') @IsBoolean() available?: boolean;
}

// =============== Merchants ===============
@Injectable()
export class MerchantsService {
  constructor(
    @InjectRepository(Merchant) private repo: Repository<Merchant>,
    private activity: ActivityService,
  ) {}

  /** Load a merchant and make sure `actor` owns it (admins pass). */
  async assertOwner(id: number, actor: AuthUser): Promise<Merchant> {
    const m = await this.repo.findOneBy({ id });
    if (!m) throw new NotFoundException('Merchant not found');
    if (actor.role !== 'admin' && m.ownerId !== actor.id) {
      throw new ForbiddenException('You can only manage your own store');
    }
    return m;
  }

  list(q: MerchantQueryDto, viewer?: AuthUser) {
    const qb = this.repo.createQueryBuilder('m').orderBy('m.name', 'ASC');
    if (viewer?.role === 'admin') {
      if (q.status) qb.andWhere('m.status = :st', { st: q.status });
    } else {
      qb.andWhere("m.status = 'verified'");
    }
    if (q.search) qb.andWhere('m.name LIKE :s', { s: `%${q.search}%` });
    if (q.area) qb.andWhere('m.area = :a', { a: q.area });
    if (q.barangay) qb.andWhere('m.barangay = :b', { b: q.barangay });
    return qb.getMany();
  }

  async findOne(id: number, viewer?: AuthUser) {
    const m = await this.repo.findOne({ where: { id }, relations: { menuItems: true } });
    if (!m) throw new NotFoundException('Merchant not found');
    const privileged = viewer?.role === 'admin' || (viewer && m.ownerId === viewer.id);
    if (m.status !== 'verified' && !privileged) throw new NotFoundException('Merchant not found');
    // Sold-out items (isAvailable = false) are kept so the UI can label them; available first, then by price.
    m.menuItems.sort((a, b) => Number(b.isAvailable) - Number(a.isAvailable) || a.price - b.price);
    return m;
  }

  async mine(actor: AuthUser) {
    const m = await this.repo.findOne({ where: { ownerId: actor.id }, relations: { menuItems: true } });
    if (!m) throw new NotFoundException('You do not have a store yet');
    return m;
  }

  async update(id: number, dto: UpdateMerchantDto, actor: AuthUser, ip: string | null) {
    const m = await this.assertOwner(id, actor);
    if (m.status === 'suspended' && actor.role !== 'admin') throw new ForbiddenException('Store is suspended');
    await this.repo.update(id, dto);
    await this.activity.log(actor, 'MERCHANT_UPDATE', 'merchant', id, { changes: dto }, ip);
    return this.repo.findOneBy({ id });
  }

  async updateStatus(id: number, dto: UpdateMerchantStatusDto, actor: AuthUser, ip: string | null) {
    const m = await this.repo.findOneBy({ id });
    if (!m) throw new NotFoundException('Merchant not found');
    await this.repo.update(id, { status: dto.status });
    await this.activity.log(
      actor, 'MERCHANT_STATUS_UPDATE', 'merchant', id,
      { from: m.status, to: dto.status, reason: dto.reason ?? null }, ip,
    );
    return { ...m, status: dto.status };
  }
}

@Controller('merchants')
export class MerchantsController {
  constructor(private service: MerchantsService) {}

  @Public() @Get()
  list(@Query() q: MerchantQueryDto, @CurrentUser() u?: AuthUser) {
    return this.service.list(q, u);
  }

  /** The logged-in merchant's own store (any status). */
  @Get('me') @Roles('merchant')
  mine(@CurrentUser() u: AuthUser) {
    return this.service.mine(u);
  }

  @Public() @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() u?: AuthUser) {
    return this.service.findOne(id, u);
  }

  @Put(':id') @Roles('merchant', 'admin')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMerchantDto, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.update(id, dto, u, ip);
  }

  @Put(':id/status') @Roles('admin')
  updateStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMerchantStatusDto, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.updateStatus(id, dto, u, ip);
  }
}

// =============== Menu ===============
@Injectable()
export class MenuService {
  constructor(
    @InjectRepository(MenuItem) private repo: Repository<MenuItem>,
    @InjectRepository(Merchant) private merchants: Repository<Merchant>,
    @InjectRepository(Recipe) private recipes: Repository<Recipe>,
    private merchantsService: MerchantsService,
    private activity: ActivityService,
  ) {}

  async list(q: MenuQueryDto, viewer?: AuthUser) {
    const qb = this.repo
      .createQueryBuilder('mi')
      .innerJoinAndSelect('mi.merchant', 'm')
      .orderBy('mi.isAvailable', 'DESC') // sold-out items last
      .addOrderBy('mi.price', 'ASC');

    // Public sees items (incl. sold out) from verified stores only; owners/admins asking for
    // their own merchantId also see their store while it's pending/suspended.
    let privileged = false;
    if (q.merchantId && viewer) {
      const m = await this.merchants.findOneBy({ id: q.merchantId });
      privileged = viewer.role === 'admin' || m?.ownerId === viewer.id;
    }
    if (!privileged) qb.andWhere("m.status = 'verified'");
    if (q.available !== undefined) qb.andWhere('mi.isAvailable = :av', { av: q.available ? 1 : 0 });

    if (q.merchantId) qb.andWhere('mi.merchantId = :mid', { mid: q.merchantId });
    if (q.recipeId) qb.andWhere('mi.recipeId = :rid', { rid: q.recipeId });
    if (q.search) qb.andWhere('mi.name LIKE :s', { s: `%${q.search}%` });
    if (q.barangay) qb.andWhere('m.barangay = :b', { b: q.barangay });
    if (q.maxPrice !== undefined) qb.andWhere('mi.price <= :mp', { mp: q.maxPrice });
    if (q.isLimited !== undefined) qb.andWhere('mi.isLimited = :lim', { lim: q.isLimited ? 1 : 0 });
    let items = await qb.getMany();
    if (q.excludeAllergens?.length) {
      const bad = new Set(q.excludeAllergens);
      items = items.filter((i) => i.allergens !== null && !i.allergens.some((a) => bad.has(a)));
    }
    if (q.tags?.length) items = items.filter((i) => q.tags!.every((t) => i.tags.includes(t)));
    if (q.mealType?.length) items = items.filter((i) => q.mealType!.some((m) => i.mealTypes.includes(m)));
    return items;
  }

  private async resolveMerchant(dto: CreateMenuItemDto, actor: AuthUser): Promise<Merchant> {
    if (actor.role === 'admin') {
      if (!dto.merchantId) throw new BadRequestException('merchantId is required for admins');
      return this.merchantsService.assertOwner(dto.merchantId, actor);
    }
    const m = await this.merchants.findOneBy({ ownerId: actor.id });
    if (!m) throw new ForbiddenException('You do not have a store');
    if (dto.merchantId && dto.merchantId !== m.id) throw new ForbiddenException('You can only manage your own store');
    return m;
  }

  private async assertRecipe(recipeId?: number | null) {
    if (recipeId && !(await this.recipes.exist({ where: { id: recipeId } }))) {
      throw new BadRequestException('recipeId does not exist');
    }
  }

  private async loadOwned(id: number, actor: AuthUser) {
    const item = await this.repo.findOneBy({ id });
    if (!item) throw new NotFoundException('Menu item not found');
    const m = await this.merchantsService.assertOwner(item.merchantId, actor);
    if (m.status === 'suspended' && actor.role !== 'admin') throw new ForbiddenException('Store is suspended');
    return item;
  }

  async create(dto: CreateMenuItemDto, actor: AuthUser, ip: string | null) {
    const m = await this.resolveMerchant(dto, actor);
    if (m.status === 'suspended' && actor.role !== 'admin') throw new ForbiddenException('Store is suspended');
    await this.assertRecipe(dto.recipeId);
    const { merchantId, ...fields } = dto;
    const item = await this.repo.save(this.repo.create({ ...fields, merchantId: m.id }));
    await this.activity.log(actor, 'MENU_CREATE', 'menu_item', item.id, { merchantId: m.id, name: item.name, price: item.price }, ip);
    return item;
  }

  async update(id: number, dto: UpdateMenuItemDto, actor: AuthUser, ip: string | null) {
    const item = await this.loadOwned(id, actor);
    await this.assertRecipe(dto.recipeId);
    const { merchantId, ...fields } = dto; // can't move an item to another store
    await this.repo.update(id, fields);
    await this.activity.log(actor, 'MENU_UPDATE', 'menu_item', id, { merchantId: item.merchantId, changes: fields }, ip);
    return this.repo.findOneBy({ id });
  }

  async remove(id: number, actor: AuthUser, ip: string | null) {
    const item = await this.loadOwned(id, actor);
    await this.repo.delete(id);
    await this.activity.log(actor, 'MENU_DELETE', 'menu_item', id, { merchantId: item.merchantId, name: item.name }, ip);
  }
}

@Controller('menu')
export class MenuController {
  constructor(private service: MenuService) {}

  @Public() @Get()
  list(@Query() q: MenuQueryDto, @CurrentUser() u?: AuthUser) {
    return this.service.list(q, u);
  }

  @Post() @Roles('merchant', 'admin')
  create(@Body() dto: CreateMenuItemDto, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.create(dto, u, ip);
  }

  @Put(':id') @Roles('merchant', 'admin')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateMenuItemDto, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.update(id, dto, u, ip);
  }

  @Delete(':id') @Roles('merchant', 'admin') @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.remove(id, u, ip);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Merchant, MenuItem, Recipe])],
  controllers: [MerchantsController, MenuController],
  providers: [MerchantsService, MenuService],
})
export class MerchantsModule {}
