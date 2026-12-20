import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { User } from '../generated/prisma/client.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { UpdateSellerProfileDto } from './dto/seller-profile.dto.js';
import { SellerProfile } from './seller-profile.controller.js';

const SELLER_PROFILE_SELECT = {
  id: true,
  name: true,
  email: true,
  avatar: true,
  storeAddress: true,
  storeDescription: true,
  storeCity: true,
  storeProvince: true,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadsService: UploadsService,
  ) {}

  findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async getSellerProfile(userId: string): Promise<SellerProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: SELLER_PROFILE_SELECT,
    });
    if (!user) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }
    return user;
  }

  async updateSellerProfile(userId: string, dto: UpdateSellerProfileDto): Promise<SellerProfile> {
    const data: Record<string, string | null> = {};
    for (const field of ['storeAddress', 'storeDescription', 'storeCity', 'storeProvince'] as const) {
      const value = dto[field];
      if (value !== undefined) {
        data[field] = value || null;
      }
    }
    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
      select: SELLER_PROFILE_SELECT,
    });
    return user;
  }

  async updateSellerAvatar(
    userId: string,
    file: Express.Multer.File | undefined,
  ): Promise<SellerProfile> {
    const existing = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatar: true },
    });
    if (!existing) {
      throw new NotFoundException('Pengguna tidak ditemukan');
    }
    const avatar = await this.uploadsService.saveStandaloneImage(file);
    if (existing.avatar && existing.avatar !== avatar) {
      await this.uploadsService.removeStoredFile(existing.avatar);
    }
    return this.prisma.user.update({
      where: { id: userId },
      data: { avatar },
      select: SELLER_PROFILE_SELECT,
    });
  }
}
