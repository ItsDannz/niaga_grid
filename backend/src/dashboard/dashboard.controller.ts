import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import { DashboardService } from './dashboard.service.js';
import { QueryTrendDto } from './dto/query-trend.dto.js';
import { DashboardSummary, TrendResponse } from './mappers/dashboard.mapper.js';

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
