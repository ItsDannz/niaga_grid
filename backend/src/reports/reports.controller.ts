import { Controller, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { MailWeeklySummary } from '../mail/mail.templates';
import { ReportsService } from './reports.service';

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
