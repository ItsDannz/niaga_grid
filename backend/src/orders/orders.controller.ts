import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { QueryOrdersDto } from './dto/query-orders.dto.js';
import { OrderDetail, OrderSummary } from './mappers/order.mapper.js';
import { OrdersService } from './orders.service.js';

interface PaginatedOrders {
  data: OrderSummary[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Controller('orders')
@Roles(Role.CUSTOMER)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  async create(
    @CurrentUser() user: JwtAuthPayload,
    @Body() dto: CreateOrderDto,
  ): Promise<OrderDetail> {
    return this.ordersService.create(user.userId, user.email, dto);
  }

  @Get()
  async list(
    @CurrentUser() user: JwtAuthPayload,
    @Query() query: QueryOrdersDto,
  ): Promise<PaginatedOrders> {
    return this.ordersService.list(user.userId, query);
  }

  @Get(':id')
  async findOne(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
  ): Promise<OrderDetail> {
    return this.ordersService.findOne(user.userId, id);
  }

  @Patch(':id/pay')
  async pay(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
  ): Promise<OrderDetail> {
    return this.ordersService.pay(user.userId, id);
  }

  @Patch(':id/cancel')
  async cancel(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
  ): Promise<OrderDetail> {
    return this.ordersService.cancel(user.userId, user.email, id);
  }
}
