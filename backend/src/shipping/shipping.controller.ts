import { Body, Controller, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import { EstimateShippingDto } from './dto/estimate-shipping.dto.js';
import { ShippingQuote, ShippingService } from './shipping.service.js';

@Controller('shipping')
@Roles(Role.CUSTOMER)
export class ShippingController {
  constructor(private readonly shippingService: ShippingService) {}

  @Post('estimate')
  async estimate(
    @CurrentUser() user: JwtAuthPayload,
    @Body() dto: EstimateShippingDto,
  ): Promise<ShippingQuote> {
    return this.shippingService.estimateCart(user.userId, dto.shippingCity);
  }
}
