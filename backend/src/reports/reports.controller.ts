import { Controller, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import { MailWeeklySummary } from '../mail/mail.templates.js';
import { ReportsService } from './reports.service.js';

@Controller('seller/reports')
@Roles(Role.SELLER)
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post('weekly-summary')
  async sendWeeklySummary(
    @CurrentUser() user: JwtAuthPayload,
  ): Promise<{ message: string; summary: MailWeeklySummary }> {
    const summary = await this.reportsService.sendWeeklySummaryToSeller(user.userId);
    return { message: 'Ringkasan penjualan mingguan dikirim ke email Anda.', summary };
  }
}
