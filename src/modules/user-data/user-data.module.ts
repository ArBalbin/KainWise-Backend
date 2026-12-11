import {
  BadRequestException, Body, Controller, Delete, Get, HttpCode, Injectable, Module,
  NotFoundException, Param, ParseIntPipe, Post, Put, Query,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import {
  IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional, IsPositive, IsString,
  Max, MaxLength, Min, ValidateIf, ValidateNested,
} from 'class-validator';
import { DataSource, In, Repository } from 'typeorm';
import { AuthUser, ClientIp, CurrentUser, Public, Roles } from '../../common/auth';
import { FEEDBACK_STATUSES, FEEDBACK_TARGET_TYPES, FEEDBACK_TYPES, FeedbackTargetType, Unit, UNITS } from '../../common/constants';
import { Favorite, Feedback, Ingredient, MenuItem, PantryItem, Recipe } from '../../entities';
import { ActivityService } from '../activity/activity.module';

// =============== Favorites ===============
export class CreateFavoriteDto {
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() recipeId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() menuItemId?: number;
}

@Injectable()
export class FavoritesService {
  constructor(
    @InjectRepository(Favorite) private repo: Repository<Favorite>,
    @InjectRepository(Recipe) private recipes: Repository<Recipe>,
    @InjectRepository(MenuItem) private menu: Repository<MenuItem>,
  ) {}

  list(user: AuthUser) {
    return this.repo.find({
      where: { userId: user.id },
      relations: { recipe: true, menuItem: { merchant: true } },
      order: { createdAt: 'DESC' },
    });
  }

  async add(dto: CreateFavoriteDto, user: AuthUser) {
    if (!!dto.recipeId === !!dto.menuItemId) {
      throw new BadRequestException('Provide exactly one of recipeId or menuItemId');
    }
    if (dto.recipeId && !(await this.recipes.exist({ where: { id: dto.recipeId } }))) throw new NotFoundException('Recipe not found');
    if (dto.menuItemId && !(await this.menu.exist({ where: { id: dto.menuItemId } }))) throw new NotFoundException('Menu item not found');

    const existing = await this.repo.findOneBy(
      dto.recipeId ? { userId: user.id, recipeId: dto.recipeId } : { userId: user.id, menuItemId: dto.menuItemId },
    );
    if (existing) return existing; // idempotent
    return this.repo.save(
      this.repo.create({ userId: user.id, recipeId: dto.recipeId ?? null, menuItemId: dto.menuItemId ?? null }),
    );
  }

  async remove(id: number, user: AuthUser) {
    const res = await this.repo.delete({ id, userId: user.id });
    if (!res.affected) throw new NotFoundException('Favorite not found');
  }
}

@Controller('favorites')
export class FavoritesController {
  constructor(private service: FavoritesService) {}

  @Get() list(@CurrentUser() u: AuthUser) { return this.service.list(u); }
  @Post() add(@Body() dto: CreateFavoriteDto, @CurrentUser() u: AuthUser) { return this.service.add(dto, u); }
  @Delete(':id') @HttpCode(204)
  remove(@Param('id', ParseIntPipe) id: number, @CurrentUser() u: AuthUser) { return this.service.remove(id, u); }
}

// =============== Pantry ===============
export class PantryItemDto {
  @Type(() => Number) @IsInt() @IsPositive() ingredientId: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0, { message: 'quantity cannot be negative' }) quantity?: number | null;
  @IsOptional() @IsIn(UNITS) unit?: Unit | null;
}

export class UpdatePantryDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => PantryItemDto) items: PantryItemDto[];
}

@Injectable()
export class PantryService {
  constructor(
    @InjectRepository(PantryItem) private repo: Repository<PantryItem>,
    @InjectRepository(Ingredient) private ingredients: Repository<Ingredient>,
    private dataSource: DataSource,
  ) {}

  list(user: AuthUser) {
    return this.repo.find({ where: { userId: user.id }, order: { updatedAt: 'DESC' } });
  }

  /** Replaces the whole pantry with `items` (what the frontend checklist sends). */
  async replace(dto: UpdatePantryDto, user: AuthUser) {
    const ids = dto.items.map((i) => i.ingredientId);
    if (new Set(ids).size !== ids.length) throw new BadRequestException('Duplicate ingredientId in pantry');
    if (ids.length && (await this.ingredients.countBy({ id: In(ids) })) !== ids.length) {
      throw new BadRequestException('One or more ingredientId values do not exist');
    }
    await this.dataSource.transaction(async (em) => {
      await em.delete(PantryItem, { userId: user.id });
      if (dto.items.length) {
        await em.save(
          dto.items.map((i) =>
            em.create(PantryItem, { userId: user.id, ingredientId: i.ingredientId, quantity: i.quantity ?? null, unit: i.unit ?? null }),
          ),
        );
      }
    });
    return this.list(user);
  }
}

@Controller('pantry')
export class PantryController {
  constructor(private service: PantryService) {}
  @Get() list(@CurrentUser() u: AuthUser) { return this.service.list(u); }
  @Put() replace(@Body() dto: UpdatePantryDto, @CurrentUser() u: AuthUser) { return this.service.replace(dto, u); }
}

// =============== Feedback ===============
export class CreateFeedbackDto {
  @IsOptional() @IsIn(FEEDBACK_TYPES) type?: string;
  @IsString() @IsNotEmpty() @MaxLength(150) subject: string;
  @IsString() @IsNotEmpty() @MaxLength(5000) message: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(5) rating?: number;
  /** What is being reviewed. Send both targetType and targetId, or neither. */
  @ValidateIf((o) => o.targetType !== undefined || o.targetId !== undefined)
  @IsIn(FEEDBACK_TARGET_TYPES, { message: `targetType must be one of: ${FEEDBACK_TARGET_TYPES.join(', ')} (and targetId is required with it)` })
  targetType?: FeedbackTargetType;
  @ValidateIf((o) => o.targetType !== undefined || o.targetId !== undefined)
  @Type(() => Number) @IsInt({ message: 'targetId must be an integer (and targetType is required with it)' }) @IsPositive()
  targetId?: number;
}

class ReviewsQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() menuItemId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @IsPositive() merchantId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
}

export class UpdateFeedbackDto {
  @IsOptional() @IsIn(FEEDBACK_STATUSES) status?: string;
  @IsOptional() @IsString() @MaxLength(5000) adminResponse?: string;
}

class FeedbackQueryDto {
  @IsOptional() @IsIn(FEEDBACK_STATUSES) status?: string;
  @IsOptional() @IsIn(FEEDBACK_TYPES) type?: string;
  @IsOptional() @IsIn(FEEDBACK_TARGET_TYPES) targetType?: FeedbackTargetType;
  @IsOptional() @Type(() => Number) @IsInt() targetId?: number;
}

@Injectable()
export class FeedbackService {
  constructor(
    @InjectRepository(Feedback) private repo: Repository<Feedback>,
    @InjectRepository(Recipe) private recipes: Repository<Recipe>,
    @InjectRepository(MenuItem) private menu: Repository<MenuItem>,
    @InjectRepository(Ingredient) private ingredients: Repository<Ingredient>,
    private activity: ActivityService,
  ) {}

  async create(dto: CreateFeedbackDto, user?: AuthUser) {
    if (dto.targetType && dto.targetId) {
      const repo = { recipe: this.recipes, menu: this.menu, ingredient: this.ingredients }[dto.targetType] as Repository<{ id: number }>;
      if (!(await repo.exist({ where: { id: dto.targetId } }))) {
        throw new NotFoundException(`${dto.targetType} ${dto.targetId} not found`);
      }
    }
    return this.repo.save(this.repo.create({ ...dto, userId: user?.id ?? null }));
  }

  /** Public reviews: rated menu feedback (not dismissed). Only the reviewer's name is exposed. */
  async reviews(q: ReviewsQueryDto) {
    if (!q.menuItemId === !q.merchantId) throw new BadRequestException('Provide exactly one of menuItemId or merchantId');
    const qb = this.repo
      .createQueryBuilder('f')
      .leftJoin('f.user', 'u')
      .innerJoin(MenuItem, 'mi', 'mi.id = f.targetId')
      .where("f.targetType = 'menu'")
      .andWhere('f.rating IS NOT NULL')
      .andWhere("f.status <> 'dismissed'");
    if (q.menuItemId) qb.andWhere('f.targetId = :mid', { mid: q.menuItemId });
    if (q.merchantId) qb.andWhere('mi.merchantId = :mer', { mer: q.merchantId });

    const stats = await qb.clone().select('COUNT(*)', 'count').addSelect('AVG(f.rating)', 'avg').getRawOne();
    const rows = await qb
      .select(['f.id AS id', 'f.rating AS rating', 'f.subject AS subject', 'f.message AS message',
        'f.createdAt AS createdAt', 'u.name AS userName', 'mi.id AS menuItemId', 'mi.name AS menuItemName'])
      .orderBy('f.createdAt', 'DESC').addOrderBy('f.id', 'DESC')
      .offset((q.page - 1) * q.limit).limit(q.limit)
      .getRawMany();

    const count = Number(stats?.count ?? 0);
    return {
      count,
      averageRating: count ? Math.round(Number(stats.avg) * 10) / 10 : null,
      page: q.page,
      limit: q.limit,
      reviews: rows.map((r) => ({
        id: Number(r.id),
        rating: Number(r.rating),
        subject: r.subject,
        message: r.message,
        createdAt: r.createdAt,
        user: r.userName ? { name: r.userName } : null, // null = anonymous
        menuItem: { id: Number(r.menuItemId), name: r.menuItemName },
      })),
    };
  }

  list(q: FeedbackQueryDto) {
    return this.repo.find({
      where: {
        ...(q.status && { status: q.status }), ...(q.type && { type: q.type }),
        ...(q.targetType && { targetType: q.targetType }), ...(q.targetId && { targetId: q.targetId }),
      },
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });
  }

  async update(id: number, dto: UpdateFeedbackDto, actor: AuthUser, ip: string | null) {
    const fb = await this.repo.findOneBy({ id });
    if (!fb) throw new NotFoundException('Feedback not found');
    await this.repo.update(id, dto);
    await this.activity.log(actor, 'FEEDBACK_UPDATE', 'feedback', id, { from: fb.status, ...dto }, ip);
    return this.repo.findOneBy({ id });
  }
}

@Controller('feedback')
export class FeedbackController {
  constructor(private service: FeedbackService) {}

  /** Anyone can send feedback; it's linked to the account if a token is sent. */
  @Public() @Post()
  create(@Body() dto: CreateFeedbackDto, @CurrentUser() u?: AuthUser) { return this.service.create(dto, u); }

  /** Public: ratings for one menu item or all items of a store. */
  @Public() @Get('reviews')
  reviews(@Query() q: ReviewsQueryDto) { return this.service.reviews(q); }

  @Get() @Roles('admin')
  list(@Query() q: FeedbackQueryDto) { return this.service.list(q); }

  @Put(':id') @Roles('admin')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateFeedbackDto, @CurrentUser() u: AuthUser, @ClientIp() ip: string | null) {
    return this.service.update(id, dto, u, ip);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([Favorite, Recipe, MenuItem, PantryItem, Ingredient, Feedback])],
  controllers: [FavoritesController, PantryController, FeedbackController],
  providers: [FavoritesService, PantryService, FeedbackService],
})
export class UserDataModule {}
