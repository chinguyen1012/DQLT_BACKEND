import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Household, HouseholdSchema } from '../households/schemas/household.schema';
import { User, UserSchema } from '../users/schemas/user.schema';
import { StatsController } from './stats.controller';
import { StatsService } from './stats.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Household.name, schema: HouseholdSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [StatsController],
  providers: [StatsService],
})
export class StatsModule {}
