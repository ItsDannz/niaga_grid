import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { LOW_STOCK_THRESHOLD } from '../inventory/mappers/inventory.mapper.js';
import { MailWeeklySummary } from '../mail/mail.templates.js';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';

const ACTIVE_ORDER_FILTER = { status: { not: 'CANCELLED' } } as const;
const TOP_PRODUCT_LIMIT = 5;
const REPORT_WINDOW_DAYS = 7;

function formatPeriodLabel(start: Date, end: Date): string {
  const formatter = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${formatter.format(start)} – ${formatter.format(end)}`;
}

@Injectable()
export class ReportsService {
  private readonly logger = new Logger(ReportsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async buildWeeklySummary(sellerId: string, now: Date = new Date()): Promise<MailWeeklySummary> {
    const seller = await this.prisma.user.findUnique({
      where: { id: sellerId },
      select: { name: true },
    });
    if (!seller) {
      throw new NotFoundException('Penjual tidak ditemukan');
    }

    const end = now;
    const start = new Date(now.getTime() - REPORT_WINDOW_DAYS * 24 * 60 * 60 * 1000);
    const orderWhere: Prisma.OrderWhereInput = {
      ...ACTIVE_ORDER_FILTER,
      createdAt: { gte: start, lte: end },
      items: { some: { sellerId } },
    };

    const [revenueAggregate, orderCount, grouped, lowStock] = await Promise.all([
      this.prisma.orderItem.aggregate({
        _sum: { lineTotal: true },
        where: { sellerId, order: { ...ACTIVE_ORDER_FILTER, createdAt: { gte: start, lte: end } } },
      }),
      this.prisma.order.count({ where: orderWhere }),
      this.prisma.orderItem.groupBy({
        by: ['productId'],
        _sum: { qty: true, lineTotal: true },
        where: { sellerId, order: { ...ACTIVE_ORDER_FILTER, createdAt: { gte: start, lte: end } } },
      }),
      this.prisma.product.findMany({
        where: { sellerId, stock: { lt: LOW_STOCK_THRESHOLD } },
        orderBy: [{ stock: 'asc' }, { name: 'asc' }],
        take: TOP_PRODUCT_LIMIT,
        select: { name: true, sku: true, stock: true },
      }),
    ]);

    grouped.sort((a, b) => {
      const qtyDiff = (b._sum.qty ?? 0) - (a._sum.qty ?? 0);
      if (qtyDiff !== 0) return qtyDiff;
      return (b._sum.lineTotal ?? 0) - (a._sum.lineTotal ?? 0);
    });
    const top = grouped.slice(0, TOP_PRODUCT_LIMIT);
    const products =
      top.length > 0
        ? await this.prisma.product.findMany({
            where: { id: { in: top.map((row) => row.productId) } },
            select: { id: true, name: true },
          })
        : [];
    const productName = new Map(products.map((product) => [product.id, product.name]));

    return {
      sellerName: seller.name,
      periodLabel: formatPeriodLabel(start, end),
      revenue: revenueAggregate._sum.lineTotal ?? 0,
      orderCount,
      topProducts: top.flatMap((row) => {
        const name = productName.get(row.productId);
        return name
          ? [{ name, qty: row._sum.qty ?? 0, revenue: row._sum.lineTotal ?? 0 }]
          : [];
      }),
      lowStock,
    };
  }

  async sendWeeklySummaryToSeller(sellerId: string): Promise<MailWeeklySummary> {
    const seller = await this.prisma.user.findUnique({
      where: { id: sellerId },
      select: { email: true },
    });
    if (!seller) {
      throw new NotFoundException('Penjual tidak ditemukan');
    }
    const summary = await this.buildWeeklySummary(sellerId);
    await this.mailService.sendWeeklySalesSummary(seller.email, summary);
    return summary;
  }

  async sendWeeklySummaries(now: Date = new Date()): Promise<number> {
    const sellers = await this.prisma.user.findMany({
      where: { role: 'SELLER' },
      select: { id: true },
    });
    let sent = 0;
    for (const seller of sellers) {
      try {
        const summary = await this.buildWeeklySummary(seller.id, now);
        const user = await this.prisma.user.findUnique({
          where: { id: seller.id },
          select: { email: true },
        });
        if (!user) continue;
        await this.mailService.sendWeeklySalesSummary(user.email, summary);
        sent += 1;
      } catch (error) {
        this.logger.warn(
          `Ringkasan mingguan seller ${seller.id} gagal: ${
            error instanceof Error ? error.message : String(error)
          }`,
        );
      }
    }
    return sent;
  }
}
