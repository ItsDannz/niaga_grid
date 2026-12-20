import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { QuerySellerOrdersDto } from './dto/query-seller-orders.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import {
  SellerOrderDetail,
  SellerOrderSummary,
} from './mappers/seller-order.mapper';
import { OrdersService } from './orders.service';

interface PaginatedSellerOrders {
  data: SellerOrderSummary[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Controller('seller/orders')
@Roles(Role.SELLER)
export class SellerOrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  async list(
    @CurrentUser() user: JwtAuthPayload,
    @Query() query: QuerySellerOrdersDto,
  ): Promise<PaginatedSellerOrders> {
    return this.ordersService.listSellerOrders(user.userId, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
  ): Promise<SellerOrderDetail> {
    return this.ordersService.findSellerOrder(user.userId, id);
  }

  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
    @Body() dto: UpdateOrderStatusDto,
  ): Promise<SellerOrderDetail> {
    return this.ordersService.updateStatus(user.userId, id, dto);
  }
}
