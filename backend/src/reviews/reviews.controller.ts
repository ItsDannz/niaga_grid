import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import { CreateReviewDto } from './dto/create-review.dto.js';
import {
  ReviewEligibilityResponse,
  ReviewListResponse,
  ReviewResponse,
  ReviewsService,
} from './reviews.service.js';

@Controller('products')
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Public()
  @Get(':slug/reviews')
  async list(@Param('slug') slug: string): Promise<ReviewListResponse> {
    return this.reviewsService.listBySlug(slug);
  }

  @Roles(Role.CUSTOMER)
  @Get(':slug/reviews/eligibility')
  async eligibility(
    @CurrentUser() user: JwtAuthPayload,
    @Param('slug') slug: string,
  ): Promise<ReviewEligibilityResponse> {
    return this.reviewsService.eligibility(slug, user.userId);
  }

  @Roles(Role.CUSTOMER)
  @Post(':slug/reviews')
  async create(
    @CurrentUser() user: JwtAuthPayload,
    @Param('slug') slug: string,
    @Body() dto: CreateReviewDto,
  ): Promise<ReviewResponse> {
    return this.reviewsService.create(slug, user.userId, dto);
  }
}
