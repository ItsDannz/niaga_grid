import { ForbiddenException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryInventoryDto } from './dto/query-inventory.dto.js';
import { UpdateStockDto } from './dto/update-stock.dto.js';
import {
  InventoryProduct,
  LOW_STOCK_THRESHOLD,
  inventoryInclude,
  toInventoryProduct,
} from './mappers/inventory.mapper.js';

interface PaginatedInventory {
  data: InventoryProduct[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Injectable()
export class InventoryService {
  private readonly logger = new Logger(InventoryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async listInventory(sellerId: string, query: QueryInventoryDto): Promise<PaginatedInventory> {
    const where: Prisma.ProductWhereInput = { sellerId };
    if (query.filter === 'low') {
      where.stock = { gt: 0, lt: LOW_STOCK_THRESHOLD };
    }
    if (query.filter === 'out') {
      where.stock = { equals: 0 };
    }

    const [products, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        orderBy: { name: 'asc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        include: inventoryInclude,
      }),
      this.prisma.product.count({ where }),
    ]);

    return {
      data: products.map(toInventoryProduct),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async updateStock(sellerId: string, id: string, dto: UpdateStockDto): Promise<InventoryProduct> {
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

    const product = await this.prisma.product.update({
      where: { id },
      data:
        dto.stock >= LOW_STOCK_THRESHOLD
          ? { stock: dto.stock, lowStockAlertSent: false }
          : { stock: dto.stock },
      include: inventoryInclude,
    });

    if (dto.stock < LOW_STOCK_THRESHOLD) {
      await this.notifyLowStock(id);
    }
    return toInventoryProduct(product);
  }

  async notifyLowStock(productId: string): Promise<void> {
    try {
      const product = await this.prisma.product.findUnique({
        where: { id: productId },
        select: {
          name: true,
          sku: true,
          stock: true,
          seller: { select: { email: true } },
        },
      });
      if (!product || product.stock >= LOW_STOCK_THRESHOLD) {
        return;
      }
      const marked = await this.prisma.product.updateMany({
        where: { id: productId, lowStockAlertSent: false },
        data: { lowStockAlertSent: true },
      });
      if (marked.count === 0) {
        return;
      }
      await this.mailService.sendLowStockAlert(product.seller.email, {
        name: product.name,
        sku: product.sku,
        stock: product.stock,
      });
    } catch (error) {
      this.logger.warn(
        `Notifikasi low-stock gagal untuk produk ${productId}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }
}
