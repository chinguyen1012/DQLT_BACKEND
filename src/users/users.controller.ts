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
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { ChangePasswordDto } from '../auth/dto/change-password.dto';
import {
  CreateDanQuanDto,
  ResetPasswordDto,
  UpdateDanQuanDto,
  UpdateProfileDto,
} from './dto/user.dto';
import { UsersService } from './users.service';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  me(@Req() req: { user: AuthUser }) {
    return this.usersService.getMe(req.user._id);
  }

  @Put('me')
  updateMe(@Req() req: { user: AuthUser }, @Body() body: UpdateProfileDto) {
    return this.usersService.updateMe(req.user._id, body);
  }

  @Put('me/password')
  changePassword(
    @Req() req: { user: AuthUser },
    @Body() body: ChangePasswordDto,
  ) {
    return this.usersService.changePassword(
      req.user._id,
      body.oldPassword,
      body.newPassword,
    );
  }

  @Get()
  @Roles('BCH')
  findAll(
    @Query('q') q?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ): Promise<any> {
    return this.usersService.findAll({
      q,
      page: page ? Number(page) : undefined,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @Post()
  @Roles('BCH')
  create(@Body() body: CreateDanQuanDto) {
    return this.usersService.create(body);
  }

  @Get(':id')
  findOne(@Req() req: { user: AuthUser }, @Param('id') id: string) {
    return this.usersService.findOne(req.user, id);
  }

  @Put(':id')
  @Roles('BCH')
  update(@Param('id') id: string, @Body() body: UpdateDanQuanDto) {
    return this.usersService.update(id, body);
  }

  @Put(':id/password')
  @Roles('BCH')
  resetPassword(@Param('id') id: string, @Body() body: ResetPasswordDto) {
    return this.usersService.resetPassword(id, body);
  }

  @Delete(':id')
  @Roles('BCH')
  remove(@Param('id') id: string) {
    return this.usersService.remove(id);
  }
}
