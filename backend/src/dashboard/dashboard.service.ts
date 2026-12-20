import { Injectable } from '@nestjs/common';
import { OrderStatus } from '../generated/prisma/client.js';
import { LOW_STOCK_THRESHOLD } from '../inventory/mappers/inventory.mapper.js';
import { PrismaService } from '../prisma/prisma.service.js';
import {
  DashboardSummary,
  TopProduct,
  TrendPoint,
  TrendResponse,
  lowStockProductInclude,
  toLowStockProduct,
  toOrderStatusBreakdown,
} from './mappers/dashboard.mapper.js';
import {
  TrendRange,
  buildTrendBuckets,
  resolveBucketKey,
  startOfMonth,
  startOfToday,
  startOfWeek,
  trendWindowStart,
} from './period.js';

const TOP_PRODUCT_LIMIT = 5;
const ACTIVE_ORDER_FILTER = { status: { not: OrderStatus.CANCELLED } } as const;

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async summary(sellerId: string, now: Date = new Date()): Promise<DashboardSummary> {
    const today = startOfToday(now);
    const week = startOfWeek(now);
    const month = startOfMonth(now);

    const [revenueToday, revenueWeek, revenueMonth, ordersToday, ordersWeek, ordersMonth] =
      await Promise.all([
        this.revenueSince(sellerId, today),
        this.revenueSince(sellerId, week),
        this.revenueSince(sellerId, month),
        this.orderCountSince(sellerId, today),
        this.orderCountSince(sellerId, week),
        this.orderCountSince(sellerId, month),
      ]);

    const [topProducts, lowStockProducts, breakdown] = await Promise.all([
      this.topProducts(sellerId),
      this.lowStockProducts(sellerId),
      this.orderStatusBreakdown(sellerId),
    ]);

    return {
      revenue: { today: revenueToday, thisWeek: revenueWeek, thisMonth: revenueMonth },
      orderCount: { today: ordersToday, thisWeek: ordersWeek, thisMonth: ordersMonth },
      topProducts,
      lowStockProducts,
      orderStatusBreakdown: breakdown,
    };
  }

  async trend(
    sellerId: string,
    range: TrendRange,
    now: Date = new Date(),
  ): Promise<TrendResponse> {
    const buckets = buildTrendBuckets(range, now);
    const since = trendWindowStart(range, now);

    const items = await this.prisma.orderItem.findMany({
      where: {
        sellerId,
        order: {
          ...ACTIVE_ORDER_FILTER,
          createdAt: { gte: since, lte: now },
        },
      },
      select: { orderId: true, lineTotal: true, order: { select: { createdAt: true } } },
    });

    const points: TrendPoint[] = buckets.map((bucket) => ({
      bucket,
      revenue: 0,
      orderCount: 0,
    }));
    const indexByBucket = new Map(buckets.map((bucket, index) => [bucket, index]));
    const orderIdsByBucket = buckets.map(() => new Set<string>());

    for (const item of items) {
      const key = resolveBucketKey(item.order.createdAt, range);
      const index = indexByBucket.get(key);
      if (index === undefined) {
        continue;
      }
      points[index].revenue += item.lineTotal;
      orderIdsByBucket[index].add(item.orderId);
    }
    points.forEach((point, index) => {
      point.orderCount = orderIdsByBucket[index].size;
    });

    return { range, points };
  }

  private async revenueSince(sellerId: string, since: Date): Promise<number> {
    const result = await this.prisma.orderItem.aggregate({
      _sum: { lineTotal: true },
      where: {
        sellerId,
        order: { ...ACTIVE_ORDER_FILTER, createdAt: { gte: since } },
      },
    });
    return result._sum.lineTotal ?? 0;
  }

  private async orderCountSince(sellerId: string, since: Date): Promise<number> {
    return this.prisma.order.count({
      where: {
        ...ACTIVE_ORDER_FILTER,
        createdAt: { gte: since },
        items: { some: { sellerId } },
      },
    });
  }

  private async topProducts(sellerId: string): Promise<TopProduct[]> {
    const grouped = await this.prisma.orderItem.groupBy({
      by: ['productId'],
      _sum: { qty: true, lineTotal: true },
      where: { sellerId, order: ACTIVE_ORDER_FILTER },
    });
    if (grouped.length === 0) {
      return [];
    }

    grouped.sort((a, b) => {
      const qtyDiff = (b._sum.qty ?? 0) - (a._sum.qty ?? 0);
      if (qtyDiff !== 0) {
        return qtyDiff;
      }
      const revenueDiff = (b._sum.lineTotal ?? 0) - (a._sum.lineTotal ?? 0);
      if (revenueDiff !== 0) {
        return revenueDiff;
      }
      return a.productId < b.productId ? -1 : a.productId > b.productId ? 1 : 0;
    });

    const top = grouped.slice(0, TOP_PRODUCT_LIMIT);
    const products = await this.prisma.product.findMany({
      where: { id: { in: top.map((row) => row.productId) } },
      select: { id: true, name: true, sku: true },
    });
    const productById = new Map(products.map((product) => [product.id, product]));

    return top.flatMap((row) => {
      const product = productById.get(row.productId);
      if (!product) {
        return [];
      }
      return [
        {
          productId: product.id,
          name: product.name,
          sku: product.sku,
          qtySold: row._sum.qty ?? 0,
          revenue: row._sum.lineTotal ?? 0,
        },
      ];
    });
  }

  private async lowStockProducts(sellerId: string): Promise<DashboardSummary['lowStockProducts']> {
    const products = await this.prisma.product.findMany({
      where: { sellerId, stock: { lt: LOW_STOCK_THRESHOLD } },
      orderBy: [{ stock: 'asc' }, { name: 'asc' }],
      include: lowStockProductInclude,
    });
    return products.map(toLowStockProduct);
  }

  private async orderStatusBreakdown(
    sellerId: string,
  ): Promise<DashboardSummary['orderStatusBreakdown']> {
    const grouped = await this.prisma.order.groupBy({
      by: ['status'],
      where: { items: { some: { sellerId } } },
      _count: { _all: true },
    });
    return toOrderStatusBreakdown(grouped);
  }
}
