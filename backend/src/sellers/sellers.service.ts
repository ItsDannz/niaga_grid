import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

export interface PublicSellerProfile {
  id: string;
  name: string;
  avatar: string | null;
  storeDescription: string | null;
  storeAddress: string | null;
  storeCity: string | null;
  storeProvince: string | null;
  joinedAt: string;
  productCount: number;
  soldCount: number;
  rating: {
    average: number;
    count: number;
  };
}

@Injectable()
export class SellersService {
  constructor(private readonly prisma: PrismaService) {}

  async findPublicStore(id: string): Promise<PublicSellerProfile> {
    const seller = await this.prisma.user.findFirst({
      where: { id, role: 'SELLER' },
      select: {
        id: true,
        name: true,
        avatar: true,
        storeDescription: true,
        storeAddress: true,
        storeCity: true,
        storeProvince: true,
        createdAt: true,
      },
    });
    if (!seller) {
      throw new NotFoundException('Toko penjual tidak ditemukan');
    }

    const activeProducts = { sellerId: seller.id, isActive: true };
    const [productCount, sold, reviewAggregate] = await Promise.all([
      this.prisma.product.count({ where: activeProducts }),
      this.prisma.product.aggregate({ where: activeProducts, _sum: { soldCount: true } }),
      this.prisma.review.aggregate({
        where: { product: activeProducts },
        _avg: { rating: true },
        _count: true,
      }),
    ]);

    return {
      id: seller.id,
      name: seller.name,
      avatar: seller.avatar,
      storeDescription: seller.storeDescription,
      storeAddress: seller.storeAddress,
      storeCity: seller.storeCity,
      storeProvince: seller.storeProvince,
      joinedAt: seller.createdAt.toISOString(),
      productCount,
      soldCount: sold._sum.soldCount ?? 0,
      rating: {
        average: reviewAggregate._avg.rating ? Number(reviewAggregate._avg.rating.toFixed(1)) : 0,
        count: reviewAggregate._count,
      },
    };
  }
}
