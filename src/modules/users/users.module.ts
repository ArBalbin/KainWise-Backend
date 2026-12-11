import {
  Body, Controller, ForbiddenException, Get, Injectable, Module, NotFoundException, Param, ParseIntPipe, Put, Query,
} from '@nestjs/common';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { Repository } from 'typeorm';
import { AuthUser, ClientIp, CurrentUser, Roles } from '../../common/auth';
import { Role, ROLES } from '../../common/constants';
import { User } from '../../entities';
import { ActivityService } from '../activity/activity.module';

export class UpdateRoleDto {
  @IsIn(ROLES, { message: `role must be one of: ${ROLES.join(', ')}` }) role: Role;
}

class UsersQueryDto {
  @IsOptional() @IsString() search?: string; // name or email
  @IsOptional() @IsIn(ROLES) role?: Role;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(200) limit = 50;
}

/** Only these fields ever leave the API (never password_hash). */
const SAFE_FIELDS = ['u.id', 'u.name', 'u.email', 'u.role'];

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private repo: Repository<User>,
    private activity: ActivityService,
  ) {}

  async list(q: UsersQueryDto) {
    const qb = this.repo
      .createQueryBuilder('u')
      .select(SAFE_FIELDS)
      .orderBy('u.id', 'ASC')
      .skip((q.page - 1) * q.limit)
      .take(q.limit);
    if (q.role) qb.andWhere('u.role = :role', { role: q.role });
    if (q.search) qb.andWhere('(u.name LIKE :s OR u.email LIKE :s)', { s: `%${q.search}%` });
    const [data, total] = await qb.getManyAndCount();
    return { data, total, page: q.page, limit: q.limit };
  }

  async updateRole(id: number, dto: UpdateRoleDto, actor: AuthUser, ip: string | null) {
    if (id === actor.id) throw new ForbiddenException('You cannot change your own role');
    const user = await this.repo.findOneBy({ id });
    if (!user) throw new NotFoundException('User not found');
    if (user.role !== dto.role) {
      await this.repo.update(id, { role: dto.role });
      await this.activity.log(actor, 'USER_ROLE_UPDATE', 'user', id, { email: user.email, from: user.role, to: dto.role }, ip);
    }
    return { id: user.id, name: user.name, email: user.email, role: dto.role };
  }
}

@Controller('users')
@Roles('admin')
export class UsersController {
  constructor(private service: UsersService) {}

  @Get()
  list(@Query() q: UsersQueryDto) {
    return this.service.list(q);
  }

  @Put(':id/role')
  updateRole(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateRoleDto,
    @CurrentUser() u: AuthUser,
    @ClientIp() ip: string | null,
  ) {
    return this.service.updateRole(id, dto, u, ip);
  }
}

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
