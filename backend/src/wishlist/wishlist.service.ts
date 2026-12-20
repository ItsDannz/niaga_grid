import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { ProductSummary, productSummaryInclude, toProductSummary } from '../products/mappers/product.mapper.js';

export interface WishlistResponse {
  data: ProductSummary[];
}

@Injectable()
export class WishlistService {
  constructor(private readonly prisma: PrismaService) {}

  async list(userId: string): Promise<WishlistResponse> {
    const items = await this.prisma.wishlistItem.findMany({
      where: { userId, product: { isActive: true } },
      include: { product: { include: productSummaryInclude } },
      orderBy: { createdAt: 'desc' },
    });
    return { data: items.map((item) => toProductSummary(item.product)) };
  }

  async add(userId: string, productId: string): Promise<WishlistResponse> {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, isActive: true },
    });
    if (!product) {
      throw new NotFoundException('Produk tidak ditemukan');
    }
    if (!product.isActive) {
      throw new BadRequestException('Produk tidak aktif');
    }

    await this.prisma.wishlistItem.upsert({
      where: { userId_productId: { userId, productId } },
      create: { userId, productId },
      update: {},
    });
    return this.list(userId);
  }

  async remove(userId: string, productId: string): Promise<WishlistResponse> {
    await this.prisma.wishlistItem.deleteMany({ where: { userId, productId } });
    return this.list(userId);
  }
}
