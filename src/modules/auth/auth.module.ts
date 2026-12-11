import {
  Body, ConflictException, Controller, Get, HttpCode, Injectable, Module, Post, UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { PassportModule, PassportStrategy } from '@nestjs/passport';
import { InjectRepository, TypeOrmModule } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Transform } from 'class-transformer';
import {
  IsEmail, IsIn, IsNotEmpty, IsOptional, IsString, MaxLength, MinLength, ValidateIf,
} from 'class-validator';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { DataSource, Repository } from 'typeorm';
import { AuthUser, CurrentUser, Public } from '../../common/auth';
import { Merchant, User } from '../../entities';

// ---------- DTOs ----------
export class RegisterDto {
  @IsString() @IsNotEmpty() @MaxLength(100) name: string;
  @Transform(({ value }) => String(value ?? '').trim().toLowerCase())
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(72) password: string;
  /** Admin accounts can't self-register. */
  @IsOptional() @IsIn(['user', 'merchant']) role?: 'user' | 'merchant';

  // Store details — required when role = merchant
  @ValidateIf((o) => o.role === 'merchant') @IsString() @IsNotEmpty() @MaxLength(150) storeName?: string;
  @ValidateIf((o) => o.role === 'merchant') @IsString() @IsNotEmpty() @MaxLength(100) barangay?: string;
  @IsOptional() @IsString() @MaxLength(100) area?: string;
  @IsOptional() @IsString() @MaxLength(255) address?: string;
  @IsOptional() @IsString() @MaxLength(50) contact?: string;
  @IsOptional() @IsString() @MaxLength(120) hours?: string;
}

export class LoginDto {
  @Transform(({ value }) => String(value ?? '').trim().toLowerCase())
  @IsEmail() email: string;
  @IsString() @IsNotEmpty() password: string;
}

// ---------- JWT strategy ----------
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService, @InjectRepository(User) private users: Repository<User>) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      secretOrKey: config.getOrThrow<string>('JWT_SECRET'),
    });
  }

  /** Re-load the user each request so role changes / deactivation apply immediately. */
  async validate(payload: { sub: number }): Promise<AuthUser> {
    const user = await this.users.findOne({ where: { id: payload.sub } });
    if (!user || !user.isActive) throw new UnauthorizedException('Account not found or disabled');
    return { id: user.id, email: user.email, role: user.role, name: user.name };
  }
}

// ---------- Service ----------
@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Merchant) private merchants: Repository<Merchant>,
    private jwt: JwtService,
    private config: ConfigService,
    private dataSource: DataSource,
  ) {}

  private sign(user: User) {
    return this.jwt.sign({ sub: user.id, role: user.role });
  }

  private publicUser(u: User) {
    const { passwordHash, ...rest } = u as User & { passwordHash?: string };
    return rest;
  }

  async register(dto: RegisterDto) {
    if (await this.users.exist({ where: { email: dto.email } })) {
      throw new ConflictException('Email is already registered');
    }
    const rounds = Number(this.config.get('BCRYPT_SALT_ROUNDS') ?? 10);
    const passwordHash = await bcrypt.hash(dto.password, rounds);
    const role = dto.role ?? 'user';

    const { user, merchant } = await this.dataSource.transaction(async (em) => {
      const user = await em.save(em.create(User, { name: dto.name, email: dto.email, passwordHash, role }));
      let merchant: Merchant | null = null;
      if (role === 'merchant') {
        merchant = await em.save(
          em.create(Merchant, {
            ownerId: user.id,
            name: dto.storeName!,
            barangay: dto.barangay!,
            area: dto.area ?? 'Naga City',
            address: dto.address ?? null,
            contact: dto.contact ?? null,
            hours: dto.hours ?? null,
            status: 'pending',
          }),
        );
      }
      return { user, merchant };
    });

    return { accessToken: this.sign(user), user: this.publicUser(user), merchant };
  }

  async login(dto: LoginDto) {
    const user = await this.users
      .createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.email = :email', { email: dto.email })
      .getOne();
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid email or password');
    }
    if (!user.isActive) throw new UnauthorizedException('Account is disabled');
    return { accessToken: this.sign(user), user: this.publicUser(user) };
  }

  async me(auth: AuthUser) {
    const user = await this.users.findOneByOrFail({ id: auth.id });
    const merchant = user.role === 'merchant' ? await this.merchants.findOneBy({ ownerId: user.id }) : null;
    return { user, merchant };
  }
}

// ---------- Controller ----------
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Public() @Post('register')
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Public() @Post('login') @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return this.auth.me(user);
  }
}

@Module({
  imports: [
    TypeOrmModule.forFeature([User, Merchant]),
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: config.get<string>('JWT_EXPIRES_IN') ?? '7d' },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
