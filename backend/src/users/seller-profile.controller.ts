import { Body, Controller, Get, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import { UpdateSellerProfileDto } from './dto/seller-profile.dto.js';
import { UsersService } from './users.service.js';

export interface SellerProfile {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  storeAddress: string | null;
  storeDescription: string | null;
  storeCity: string | null;
  storeProvince: string | null;
}

@Controller('seller/profile')
@Roles(Role.SELLER)
export class SellerProfileController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async getProfile(@CurrentUser() user: JwtAuthPayload): Promise<SellerProfile> {
    return this.usersService.getSellerProfile(user.userId);
  }

  @Patch()
  async updateProfile(
    @CurrentUser() user: JwtAuthPayload,
    @Body() dto: UpdateSellerProfileDto,
  ): Promise<SellerProfile> {
    return this.usersService.updateSellerProfile(user.userId, dto);
  }

  @Post('avatar')
  @UseInterceptors(FileInterceptor('avatar'))
  async uploadAvatar(
    @CurrentUser() user: JwtAuthPayload,
    @UploadedFile() file: Express.Multer.File | undefined,
  ): Promise<SellerProfile> {
    return this.usersService.updateSellerAvatar(user.userId, file);
  }
}
