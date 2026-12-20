import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { CartService } from './cart.service';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { CartResponse } from './mappers/cart.mapper';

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
