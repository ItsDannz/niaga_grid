import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Public } from '../common/decorators/public.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { Role } from '../generated/prisma/client.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { QueryProductsDto, QuerySellerProductsDto } from './dto/query-products.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { ProductDetail, ProductSummary } from './mappers/product.mapper.js';
import { ProductsService } from './products.service.js';

interface PaginatedProducts {
  data: ProductSummary[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Controller('products')
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Public()
  @Get()
  async list(@Query() query: QueryProductsDto): Promise<PaginatedProducts> {
    return this.productsService.listPublic(query);
  }

  @Public()
  @Get(':slug')
  async findBySlug(@Param('slug') slug: string): Promise<ProductDetail> {
    return this.productsService.findBySlug(slug);
  }

  @Roles(Role.SELLER)
  @Post()
  async create(
    @CurrentUser() user: JwtAuthPayload,
    @Body() dto: CreateProductDto,
  ): Promise<ProductDetail> {
    return this.productsService.create(user.userId, dto);
  }

  @Roles(Role.SELLER)
  @Patch(':id')
  async update(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
    @Body() dto: UpdateProductDto,
  ): Promise<ProductDetail> {
    return this.productsService.update(user.userId, id, dto);
  }

  @Roles(Role.SELLER)
  @Delete(':id')
  async remove(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
  ): Promise<{ message: string }> {
    return this.productsService.remove(user.userId, id);
  }
}

@Controller('seller/products')
export class SellerProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Roles(Role.SELLER)
  @Get()
  async list(
    @CurrentUser() user: JwtAuthPayload,
    @Query() query: QuerySellerProductsDto,
  ): Promise<PaginatedProducts> {
    return this.productsService.listSeller(user.userId, query);
  }

  @Roles(Role.SELLER)
  @Get(':id')
  async findOne(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
  ): Promise<ProductDetail> {
    return this.productsService.findSellerProduct(user.userId, id);
  }
}
