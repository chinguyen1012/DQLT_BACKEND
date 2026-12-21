import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { HouseholdsModule } from './households/households.module';
import { StatsModule } from './stats/stats.module';
import { SeedModule } from './seed/seed.module';
import { GeoModule } from './geo/geo.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>(
          'MONGO_URI',
          'mongodb://127.0.0.1:27017/dqlt',
        ),
      }),
    }),
    AuthModule,
    UsersModule,
    HouseholdsModule,
    StatsModule,
    SeedModule,
    GeoModule,
  ],
})
export class AppModule {}
