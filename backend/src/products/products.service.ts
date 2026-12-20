import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UploadsService } from '../uploads/uploads.service.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { QueryProductsDto, QuerySellerProductsDto, ProductSort } from './dto/query-products.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import {
  ProductDetail,
  ProductSummary,
  productDetailInclude,
  productSummaryInclude,
  toProductDetail,
  toProductSummary,
} from './mappers/product.mapper.js';
import { buildSku, randomSuffix, slugify } from './product-identity.js';

interface PaginatedProducts {
  data: ProductSummary[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

const SORT_ORDER: Record<ProductSort, Prisma.ProductOrderByWithRelationInput> = {
  price_asc: { price: 'asc' },
  price_desc: { price: 'desc' },
  newest: { createdAt: 'desc' },
  popular: { soldCount: 'desc' },
};

const MAX_UNIQUE_ATTEMPTS = 5;

@Injectable()
export class ProductsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly uploadsService: UploadsService,
  ) {}

  async listPublic(query: QueryProductsDto): Promise<PaginatedProducts> {
    const where = this.buildPublicWhere(query);
    return this.paginate(where, SORT_ORDER[query.sort], query.page, query.limit);
  }

  async findBySlug(slug: string): Promise<ProductDetail> {
    const product = await this.prisma.product.findFirst({
      where: { slug, isActive: true },
      include: productDetailInclude,
    });
    if (!product) {
      throw new NotFoundException('Produk tidak ditemukan');
    }
    return toProductDetail(product);
  }

  async listSeller(sellerId: string, query: QuerySellerProductsDto): Promise<PaginatedProducts> {
    const where: Prisma.ProductWhereInput = { sellerId };
    const search = query.q?.trim();
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (query.isActive !== undefined) {
      where.isActive = query.isActive;
    }
    return this.paginate(where, { createdAt: 'desc' }, query.page, query.limit);
  }

  async findSellerProduct(sellerId: string, id: string): Promise<ProductDetail> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: productDetailInclude,
    });
    if (!product) {
      throw new NotFoundException('Produk tidak ditemukan');
    }
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('Anda bukan pemilik produk ini');
    }
    return toProductDetail(product);
  }

  async create(sellerId: string, dto: CreateProductDto): Promise<ProductDetail> {
    const category = await this.prisma.category.findUnique({
      where: { id: dto.categoryId },
      select: { slug: true },
    });
    if (!category) {
      throw new BadRequestException('Kategori tidak ditemukan');
    }

    const baseSlug = slugify(dto.name) || 'produk';
    for (let attempt = 0; attempt < MAX_UNIQUE_ATTEMPTS; attempt += 1) {
      const slug = attempt === 0 ? baseSlug : `${baseSlug}-${randomSuffix()}`;
      const sku = buildSku(category.slug, slug);
      try {
        const product = await this.prisma.product.create({
          data: {
            sellerId,
            categoryId: dto.categoryId,
            name: dto.name,
            description: dto.description,
            price: dto.price,
            stock: dto.stock,
            slug,
            sku,
          },
          include: productDetailInclude,
        });
        return toProductDetail(product);
      } catch (error) {
        if (!isUniqueViolation(error) || attempt === MAX_UNIQUE_ATTEMPTS - 1) {
          if (isUniqueViolation(error)) {
            throw new ConflictException('Gagal membuat slug/SKU unik');
          }
          throw error;
        }
      }
    }
    throw new ConflictException('Gagal membuat slug/SKU unik');
  }

  async update(sellerId: string, id: string, dto: UpdateProductDto): Promise<ProductDetail> {
    const existing = await this.prisma.product.findUnique({
      where: { id },
      select: { sellerId: true },
    });
    if (!existing) {
      throw new NotFoundException('Produk tidak ditemukan');
    }
    if (existing.sellerId !== sellerId) {
      throw new ForbiddenException('Anda bukan pemilik produk ini');
    }

    const data: Prisma.ProductUncheckedUpdateInput = {};
    if (dto.name !== undefined) data.name = dto.name;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.price !== undefined) data.price = dto.price;
    if (dto.stock !== undefined) data.stock = dto.stock;
    if (dto.isActive !== undefined) data.isActive = dto.isActive;
    if (dto.categoryId !== undefined) {
      const category = await this.prisma.category.findUnique({
        where: { id: dto.categoryId },
        select: { id: true },
      });
      if (!category) {
        throw new BadRequestException('Kategori tidak ditemukan');
      }
      data.categoryId = dto.categoryId;
    }

    if (Object.keys(data).length === 0) {
      const product = await this.prisma.product.findUnique({
        where: { id },
        include: productDetailInclude,
      });
      if (!product) {
        throw new NotFoundException('Produk tidak ditemukan');
      }
      return toProductDetail(product);
    }

    if (dto.name !== undefined) {
      const baseSlug = slugify(dto.name) || 'produk';
      for (let attempt = 0; attempt < MAX_UNIQUE_ATTEMPTS; attempt += 1) {
        data.slug = attempt === 0 ? baseSlug : `${baseSlug}-${randomSuffix()}`;
        try {
          const product = await this.prisma.product.update({
            where: { id },
            data,
            include: productDetailInclude,
          });
          return toProductDetail(product);
        } catch (error) {
          if (!isUniqueViolation(error) || attempt === MAX_UNIQUE_ATTEMPTS - 1) {
            if (isUniqueViolation(error)) {
              throw new ConflictException('Gagal membuat slug unik');
            }
            throw error;
          }
        }
      }
    }

    const product = await this.prisma.product.update({
      where: { id },
      data,
      include: productDetailInclude,
    });
    return toProductDetail(product);
  }

  async remove(sellerId: string, id: string): Promise<{ message: string }> {
    const product = await this.prisma.product.findUnique({
      where: { id },
      select: { sellerId: true, images: { select: { path: true } } },
    });
    if (!product) {
      throw new NotFoundException('Produk tidak ditemukan');
    }
    if (product.sellerId !== sellerId) {
      throw new ForbiddenException('Anda bukan pemilik produk ini');
    }

    await this.prisma.product.delete({ where: { id } });
    await this.uploadsService.removeProductFiles(product.images.map((image) => image.path));
    return { message: 'Produk dihapus' };
  }

  private buildPublicWhere(query: QueryProductsDto): Prisma.ProductWhereInput {
    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.maxPrice < query.minPrice
    ) {
      throw new BadRequestException('maxPrice harus lebih besar atau sama dengan minPrice');
    }

    const where: Prisma.ProductWhereInput = { isActive: true };
    const search = query.q?.trim();
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (query.category) {
      where.category = { slug: query.category };
    }
    if (query.sellerId) {
      where.sellerId = query.sellerId;
    }
    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.price = { gte: query.minPrice, lte: query.maxPrice };
    }
    if (query.inStock !== undefined) {
      where.stock = query.inStock ? { gt: 0 } : { equals: 0 };
    }
    return where;
  }

  private async paginate(
    where: Prisma.ProductWhereInput,
    orderBy: Prisma.ProductOrderByWithRelationInput,
    page: number,
    limit: number,
  ): Promise<PaginatedProducts> {
    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
        include: productSummaryInclude,
      }),
      this.prisma.product.count({ where }),
    ]);
    return {
      data: products.map(toProductSummary),
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}
