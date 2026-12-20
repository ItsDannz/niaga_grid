import { Prisma } from '../../generated/prisma/client.js';

export const LOW_STOCK_THRESHOLD = 10;

export const inventoryInclude = {
  images: { orderBy: { order: 'asc' }, take: 1 },
} satisfies Prisma.ProductInclude;

type InventoryRow = Prisma.ProductGetPayload<{ include: typeof inventoryInclude }>;

export interface InventoryProduct {
  id: string;
  name: string;
  sku: string;
  stock: number;
  isActive: boolean;
  soldCount: number;
  lowStock: boolean;
  outOfStock: boolean;
  thumbnail: string | null;
  updatedAt: string;
}

export function toInventoryProduct(product: InventoryRow): InventoryProduct {
  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    stock: product.stock,
    isActive: product.isActive,
    soldCount: product.soldCount,
    lowStock: product.stock > 0 && product.stock < LOW_STOCK_THRESHOLD,
    outOfStock: product.stock === 0,
    thumbnail: product.images[0]?.path ?? null,
    updatedAt: product.updatedAt.toISOString(),
  };
}
