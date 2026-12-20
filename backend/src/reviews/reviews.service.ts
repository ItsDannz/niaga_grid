import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateReviewDto } from './dto/create-review.dto.js';

export interface ReviewResponse {
  id: string;
  productId: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface ReviewListResponse {
  data: ReviewResponse[];
  summary: {
    average: number;
    count: number;
  };
}

export interface ReviewEligibilityResponse {
  hasPurchased: boolean;
  alreadyReviewed: boolean;
  canReview: boolean;
}

const REVIEW_CUSTOMER_SELECT = { customer: { select: { name: true } } } as const;

@Injectable()
export class ReviewsService {
  constructor(private readonly prisma: PrismaService) {}

  async listBySlug(slug: string): Promise<ReviewListResponse> {
    const product = await this.findActiveProduct(slug);
    const [reviews, aggregate] = await Promise.all([
      this.prisma.review.findMany({
        where: { productId: product.id },
        include: REVIEW_CUSTOMER_SELECT,
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.review.aggregate({
        where: { productId: product.id },
        _avg: { rating: true },
        _count: true,
      }),
    ]);
    const average = aggregate._avg.rating ? Number(aggregate._avg.rating.toFixed(1)) : 0;
    return {
      data: reviews.map((review) => this.toResponse(review)),
      summary: { average, count: aggregate._count },
    };
  }

  async eligibility(slug: string, customerId: string): Promise<ReviewEligibilityResponse> {
    const product = await this.findActiveProduct(slug);
    const [delivered, existing] = await Promise.all([
      this.prisma.orderItem.findFirst({
        where: { productId: product.id, order: { customerId, status: 'DELIVERED' } },
        select: { id: true },
      }),
      this.prisma.review.findUnique({
        where: { productId_customerId: { productId: product.id, customerId } },
        select: { id: true },
      }),
    ]);
    const hasPurchased = Boolean(delivered);
    const alreadyReviewed = Boolean(existing);
    return { hasPurchased, alreadyReviewed, canReview: hasPurchased && !alreadyReviewed };
  }

  async create(slug: string, customerId: string, dto: CreateReviewDto): Promise<ReviewResponse> {
    const product = await this.findActiveProduct(slug);
    const delivered = await this.prisma.orderItem.findFirst({
      where: { productId: product.id, order: { customerId, status: 'DELIVERED' } },
      select: { id: true },
    });
    if (!delivered) {
      throw new ForbiddenException('Ulasan hanya dapat ditulis setelah pesanan produk ini berstatus DELIVERED');
    }
    const existing = await this.prisma.review.findUnique({
      where: { productId_customerId: { productId: product.id, customerId } },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('Anda sudah memberi ulasan untuk produk ini');
    }
    const review = await this.prisma.review.create({
      data: { productId: product.id, customerId, rating: dto.rating, comment: dto.comment },
      include: REVIEW_CUSTOMER_SELECT,
    });
    return this.toResponse(review);
  }

  private async findActiveProduct(slug: string): Promise<{ id: string }> {
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      select: { id: true },
    });
    if (!product) {
      throw new NotFoundException('Produk tidak ditemukan');
    }
    return product;
  }

  private toResponse(review: {
    id: string;
    productId: string;
    rating: number;
    comment: string;
    createdAt: Date;
    customer: { name: string };
  }): ReviewResponse {
    return {
      id: review.id,
      productId: review.productId,
      customerName: review.customer.name,
      rating: review.rating,
      comment: review.comment,
      createdAt: review.createdAt.toISOString(),
    };
  }
}
