import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { DashboardService } from './dashboard.service';
import { QueryTrendDto } from './dto/query-trend.dto';
import { DashboardSummary, TrendResponse } from './mappers/dashboard.mapper';

@ApiTags('seller-dashboard')
@ApiBearerAuth()
@Controller('seller/dashboard')
@Roles(Role.SELLER)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get()
  async summary(@CurrentUser() user: JwtAuthPayload): Promise<DashboardSummary> {
    return this.dashboardService.summary(user.userId);
  }

  @Get('trend')
  async trend(
    @CurrentUser() user: JwtAuthPayload,
    @Query() query: QueryTrendDto,
  ): Promise<TrendResponse> {
    return this.dashboardService.trend(user.userId, query.range);
  }
}
