import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AuthUser } from '../common/auth-user';
import { RolesGuard } from '../common/roles.guard';
import { CreateHouseholdDto, MemberDto, UpdateHouseholdDto } from './dto/household.dto';
import { HouseholdsService } from './households.service';

@ApiTags('Households')
@ApiBearerAuth()
@Controller('households')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class HouseholdsController {
  constructor(private readonly householdsService: HouseholdsService) {}

  @Get()
  list(
    @Req() req: { user: AuthUser },
    @Query('q') q?: string,
    @Query('managedBy') managedBy?: string,
    @Query('khuPho') khuPho?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.householdsService.list(req.user, {
      q,
      managedBy,
      khuPho,
      page: Number(page),
      limit: Number(limit),
    });
  }

  @Post()
  create(@Req() req: { user: AuthUser }, @Body() body: CreateHouseholdDto) {
    return this.householdsService.create(req.user, body);
  }

  @Get(':id')
  findOne(@Req() req: { user: AuthUser }, @Param('id') id: string) {
    return this.householdsService.findOne(req.user, id);
  }

  @Put(':id')
  update(
    @Req() req: { user: AuthUser },
    @Param('id') id: string,
    @Body() body: UpdateHouseholdDto,
  ) {
    return this.householdsService.update(req.user, id, body);
  }

  @Delete(':id')
  remove(@Req() req: { user: AuthUser }, @Param('id') id: string) {
    return this.householdsService.remove(req.user, id);
  }

  @Post(':id/members')
  addMember(
    @Req() req: { user: AuthUser },
    @Param('id') id: string,
    @Body() body: MemberDto,
  ) {
    return this.householdsService.addMember(req.user, id, body);
  }

  @Put(':id/members/:memberId')
  updateMember(
    @Req() req: { user: AuthUser },
    @Param('id') id: string,
    @Param('memberId') memberId: string,
    @Body() body: MemberDto,
  ) {
    return this.householdsService.updateMember(req.user, id, memberId, body);
  }

  @Delete(':id/members/:memberId')
  removeMember(
    @Req() req: { user: AuthUser },
    @Param('id') id: string,
    @Param('memberId') memberId: string,
  ) {
    return this.householdsService.removeMember(req.user, id, memberId);
  }
}
