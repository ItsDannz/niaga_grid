import { Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { WishlistResponse, WishlistService } from './wishlist.service.js';

@Controller('wishlist')
export class WishlistController {
  constructor(private readonly wishlistService: WishlistService) {}

  @Get()
  async list(@CurrentUser() user: JwtAuthPayload): Promise<WishlistResponse> {
    return this.wishlistService.list(user.userId);
  }

  @Post(':productId')
  async add(
    @CurrentUser() user: JwtAuthPayload,
    @Param('productId') productId: string,
  ): Promise<WishlistResponse> {
    return this.wishlistService.add(user.userId, productId);
  }

  @Delete(':productId')
  async remove(
    @CurrentUser() user: JwtAuthPayload,
    @Param('productId') productId: string,
  ): Promise<WishlistResponse> {
    return this.wishlistService.remove(user.userId, productId);
  }
}
