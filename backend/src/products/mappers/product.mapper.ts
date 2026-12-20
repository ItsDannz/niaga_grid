import { Prisma } from '../../generated/prisma/client.js';
import { CategoryDto, toCategoryDto } from '../../categories/category.mapper.js';
import { ProductImageDto, toProductImageDto } from '../../uploads/product-image.mapper.js';

export const productSummaryInclude = {
  category: true,
  images: { orderBy: { order: 'asc' }, take: 1 },
} satisfies Prisma.ProductInclude;

export const productDetailInclude = {
  category: true,
  images: { orderBy: { order: 'asc' } },
  seller: { select: { id: true, name: true, avatar: true, storeCity: true, storeProvince: true } },
} satisfies Prisma.ProductInclude;

type SummaryProduct = Prisma.ProductGetPayload<{ include: typeof productSummaryInclude }>;
type DetailProduct = Prisma.ProductGetPayload<{ include: typeof productDetailInclude }>;

export interface ProductSummary {
  id: string;
  slug: string;
  name: string;
  price: number;
  stock: number;
  soldCount: number;
  isActive: boolean;
  category: CategoryDto;
  thumbnail: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductDetail {
  id: string;
  sellerId: string;
  categoryId: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  stock: number;
  sku: string;
  soldCount: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  category: CategoryDto;
  images: ProductImageDto[];
  seller: {
    id: string;
    name: string;
    avatar: string | null;
    storeCity: string | null;
    storeProvince: string | null;
  };
}

export function toProductSummary(product: SummaryProduct): ProductSummary {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    price: product.price,
    stock: product.stock,
    soldCount: product.soldCount,
    isActive: product.isActive,
    category: toCategoryDto(product.category),
    thumbnail: product.images[0]?.path ?? null,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
  };
}

export function toProductDetail(product: DetailProduct): ProductDetail {
  return {
    id: product.id,
    sellerId: product.sellerId,
    categoryId: product.categoryId,
    name: product.name,
    slug: product.slug,
    description: product.description,
    price: product.price,
    stock: product.stock,
    sku: product.sku,
    soldCount: product.soldCount,
    isActive: product.isActive,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    category: toCategoryDto(product.category),
    images: product.images.map(toProductImageDto),
    seller: product.seller,
  };
}
