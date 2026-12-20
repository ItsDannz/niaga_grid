import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import { CartService } from './cart.service.js';
import { AddCartItemDto } from './dto/add-cart-item.dto.js';
import { UpdateCartItemDto } from './dto/update-cart-item.dto.js';
import { CartResponse } from './mappers/cart.mapper.js';

@Controller('cart')
@Roles(Role.CUSTOMER)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  async getCart(@CurrentUser() user: JwtAuthPayload): Promise<CartResponse> {
    return this.cartService.getCart(user.userId);
  }

  @Post('items')
  async addItem(
    @CurrentUser() user: JwtAuthPayload,
    @Body() dto: AddCartItemDto,
  ): Promise<CartResponse> {
    return this.cartService.addItem(user.userId, dto);
  }

  @Patch('items/:itemId')
  async updateItem(
    @CurrentUser() user: JwtAuthPayload,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateCartItemDto,
  ): Promise<CartResponse> {
    return this.cartService.updateItem(user.userId, itemId, dto);
  }

  @Delete('items/:itemId')
  async removeItem(
    @CurrentUser() user: JwtAuthPayload,
    @Param('itemId') itemId: string,
  ): Promise<CartResponse> {
    return this.cartService.removeItem(user.userId, itemId);
  }
}
