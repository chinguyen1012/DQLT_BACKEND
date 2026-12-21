import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { GeoService } from './geo.service';

@ApiTags('Geo')
@ApiBearerAuth()
@Controller('geo')
@UseGuards(AuthGuard('jwt'))
export class GeoController {
  constructor(private readonly geoService: GeoService) {}

  @Get('search')
  search(@Query('q') q = '') {
    return this.geoService.search(q);
  }

  @Get('reverse')
  reverse(@Query('lat') lat: string, @Query('lng') lng: string) {
    return this.geoService.reverse(Number(lat), Number(lng));
  }
}
