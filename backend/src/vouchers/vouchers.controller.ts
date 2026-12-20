import { Body, Controller, Get, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import { RedeemVoucherDto } from './dto/redeem-voucher.dto.js';
import { VouchersResponse, VouchersService } from './vouchers.service.js';

@Controller('vouchers')
@Roles(Role.CUSTOMER)
export class VouchersController {
  constructor(private readonly vouchersService: VouchersService) {}

  @Get()
  async getMine(@CurrentUser() user: JwtAuthPayload): Promise<VouchersResponse> {
    return this.vouchersService.getMine(user.userId);
  }

  @Post('daily-claim')
  async claimDaily(@CurrentUser() user: JwtAuthPayload): Promise<VouchersResponse> {
    return this.vouchersService.claimDaily(user.userId);
  }

  @Post('redeem')
  async redeem(
    @CurrentUser() user: JwtAuthPayload,
    @Body() dto: RedeemVoucherDto,
  ): Promise<VouchersResponse> {
    return this.vouchersService.redeem(user.userId, dto.code);
  }
}
