import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../users/schemas/user.schema';
import { HouseholdsController } from './households.controller';
import { HouseholdsService } from './households.service';
import { Household, HouseholdSchema } from './schemas/household.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Household.name, schema: HouseholdSchema },
      { name: User.name, schema: UserSchema },
    ]),
  ],
  controllers: [HouseholdsController],
  providers: [HouseholdsService],
})
export class HouseholdsModule {}
