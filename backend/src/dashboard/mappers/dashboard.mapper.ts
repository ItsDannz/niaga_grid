import { OrderStatus, Prisma } from '../../generated/prisma/client.js';
import { TrendRange } from '../period.js';

export interface PeriodMetric {
  today: number;
  thisWeek: number;
  thisMonth: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  sku: string;
  qtySold: number;
  revenue: number;
}

export interface LowStockProduct {
  id: string;
  name: string;
  sku: string;
  stock: number;
  thumbnail: string | null;
}

export interface OrderStatusCount {
  status: OrderStatus;
  count: number;
}

export interface DashboardSummary {
  revenue: PeriodMetric;
  orderCount: PeriodMetric;
  topProducts: TopProduct[];
  lowStockProducts: LowStockProduct[];
  orderStatusBreakdown: OrderStatusCount[];
}

export interface TrendPoint {
  bucket: string;
  revenue: number;
  orderCount: number;
}

export interface TrendResponse {
  range: TrendRange;
  points: TrendPoint[];
}

export const ORDER_STATUSES: readonly OrderStatus[] = [
  OrderStatus.PENDING,
  OrderStatus.PROCESSING,
  OrderStatus.SHIPPED,
  OrderStatus.DELIVERED,
  OrderStatus.CANCELLED,
];

export const lowStockProductInclude = {
  images: { orderBy: { order: 'asc' }, take: 1 },
} satisfies Prisma.ProductInclude;

type LowStockProductRow = Prisma.ProductGetPayload<{
  include: typeof lowStockProductInclude;
}>;

export function toLowStockProduct(product: LowStockProductRow): LowStockProduct {
  return {
    id: product.id,
    name: product.name,
    sku: product.sku,
    stock: product.stock,
    thumbnail: product.images[0]?.path ?? null,
  };
}

export function toOrderStatusBreakdown(
  grouped: { status: OrderStatus; _count: { _all: number } }[],
): OrderStatusCount[] {
  const counts = new Map<OrderStatus, number>(
    grouped.map((row) => [row.status, row._count._all]),
  );
  return ORDER_STATUSES.map((status) => ({ status, count: counts.get(status) ?? 0 }));
}
