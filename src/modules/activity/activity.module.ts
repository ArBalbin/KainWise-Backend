import { Controller, Get, Global, Injectable, Module, Query } from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Repository } from 'typeorm';
import { AuthUser, Roles } from '../../common/auth';
import { ROLES } from '../../common/constants';
import { ActivityLog } from '../../entities';

class ActivityQueryDto {
  @IsOptional() @IsIn(ROLES) role?: string;
  @IsOptional() @IsString() action?: string;
  @IsOptional() @IsString() entityType?: string;
  @IsOptional() @Type(() => Number) @IsInt() actorId?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) limit = 50;
}

@Injectable()
export class ActivityService {
  constructor(@InjectRepository(ActivityLog) private repo: Repository<ActivityLog>) {}

  /** FR 15 — record an admin/merchant action. Never throws (logging must not break the request). */
  async log(
    actor: AuthUser,
    action: string,
    entityType: string,
    entityId: number | null,
    details?: Record<string, unknown>,
    ip?: string | null,
  ) {
    if (actor.role === 'user') return;
    try {
      await this.repo.insert({
        actorId: actor.id,
        actorRole: actor.role,
        action,
        entityType,
        entityId,
        details: (details ?? null) as any,
        ipAddress: ip ?? null,
      });
    } catch (e) {
      console.error('activity_log insert failed', e);
    }
  }

  async list(q: ActivityQueryDto) {
    const qb = this.repo
      .createQueryBuilder('a')
      .leftJoin('a.actor', 'u')
      .addSelect(['u.id', 'u.name', 'u.email'])
      .orderBy('a.createdAt', 'DESC')
      .addOrderBy('a.id', 'DESC')
      .skip((q.page - 1) * q.limit)
      .take(q.limit);
    if (q.role) qb.andWhere('a.actorRole = :role', { role: q.role });
    if (q.action) qb.andWhere('a.action = :action', { action: q.action });
    if (q.entityType) qb.andWhere('a.entityType = :et', { et: q.entityType });
    if (q.actorId) qb.andWhere('a.actorId = :aid', { aid: q.actorId });
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: q.page, limit: q.limit };
  }
}

@Controller('activity')
export class ActivityController {
  constructor(private service: ActivityService) {}

  @Get()
  @Roles('admin')
  list(@Query() q: ActivityQueryDto) {
    return this.service.list(q);
  }
}

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([ActivityLog])],
  controllers: [ActivityController],
  providers: [ActivityService],
  exports: [ActivityService],
})
export class ActivityModule {}
