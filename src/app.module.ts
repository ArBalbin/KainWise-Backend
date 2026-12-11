import { Controller, Get, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtAuthGuard, Public, RolesGuard } from './common/auth';
import { dbOptions } from './config/database';
import { ActivityModule } from './modules/activity/activity.module';
import { AuthModule } from './modules/auth/auth.module';
import { IngredientsModule } from './modules/ingredients/ingredients.module';
import { MerchantsModule } from './modules/merchants/merchants.module';
import { RecipesModule } from './modules/recipes/recipes.module';
import { RecommendModule } from './modules/recommend/recommend.module';
import { UserDataModule } from './modules/user-data/user-data.module';
import { UsersModule } from './modules/users/users.module';

@Controller()
class HealthController {
  @Public() @Get('health')
  health() {
    return { status: 'ok', service: 'kainwise-api', time: new Date().toISOString() };
  }
}

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({ useFactory: dbOptions }),
    ActivityModule,
    AuthModule,
    IngredientsModule,
    RecipesModule,
    MerchantsModule,
    UserDataModule,
    UsersModule,
    RecommendModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard }, // 1. who are you?
    { provide: APP_GUARD, useClass: RolesGuard },   // 2. are you allowed?
  ],
})
export class AppModule {}
