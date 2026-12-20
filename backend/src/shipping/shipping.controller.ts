import { Body, Controller, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { EstimateShippingDto } from './dto/estimate-shipping.dto';
import { ShippingQuote, ShippingService } from './shipping.service';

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
