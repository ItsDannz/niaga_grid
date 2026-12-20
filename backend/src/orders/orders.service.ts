import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { InventoryService } from '../inventory/inventory.service.js';
import { MailOrder, MailOrderItem } from '../mail/mail.templates.js';
import { MailService } from '../mail/mail.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { QueryOrdersDto } from './dto/query-orders.dto.js';
import { QuerySellerOrdersDto } from './dto/query-seller-orders.dto.js';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto.js';
import {
  OrderDetail,
  OrderSummary,
  OrderWithItems,
  orderInclude,
  toOrderDetail,
  toOrderSummary,
} from './mappers/order.mapper.js';
import {
  SellerOrderDetail,
  SellerOrderSummary,
  toSellerOrderDetail,
  toSellerOrderSummary,
} from './mappers/seller-order.mapper.js';
import { VoucherScope } from '../generated/prisma/client.js';
import { ShippingSellerInput, ShippingService } from '../shipping/shipping.service.js';
import { generateOrderNumber } from './order-number.js';
import { isAllowedTransition } from './order-status.js';

const MAX_ORDER_NUMBER_ATTEMPTS = 5;
const MAX_WRITE_CONFLICT_ATTEMPTS = 3;

interface PaginatedOrders {
  data: OrderSummary[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

interface PaginatedSellerOrders {
  data: SellerOrderSummary[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly inventoryService: InventoryService,
    private readonly shippingService: ShippingService,
  ) {}

  async create(customerId: string, email: string, dto: CreateOrderDto): Promise<OrderDetail> {
    const order = await this.retryWriteConflict(() => this.checkout(customerId, dto));
    await this.sendMail(() => this.mailService.sendOrderConfirmation(email, toMailOrder(order)));
    await this.notifySellersOnNewOrder(order);
    for (const item of order.items) {
      await this.inventoryService.notifyLowStock(item.productId);
    }
    return toOrderDetail(order);
  }

  async list(customerId: string, query: QueryOrdersDto): Promise<PaginatedOrders> {
    const where: Prisma.OrderWhereInput = { customerId };
    if (query.status) {
      where.status = query.status;
    }
    if (query.startDate || query.endDate) {
      const start = query.startDate ? new Date(query.startDate) : undefined;
      const end = query.endDate ? new Date(query.endDate) : undefined;
      if (start && end && end < start) {
        throw new BadRequestException('endDate harus lebih besar atau sama dengan startDate');
      }
      where.createdAt = { gte: start, lte: end };
    }

    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: { items: { select: { qty: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders.map(toOrderSummary),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findOne(customerId: string, id: string): Promise<OrderDetail> {
    return toOrderDetail(await this.findOwnedOrder(customerId, id));
  }

  async pay(customerId: string, id: string): Promise<OrderDetail> {
    const order = await this.findOwnedOrder(customerId, id);
    if (order.status === 'CANCELLED') {
      throw new ConflictException('Pesanan yang dibatalkan tidak dapat dibayar');
    }
    if (order.paymentStatus === 'PAID') {
      throw new ConflictException('Pesanan sudah dibayar');
    }
    const paid = await this.prisma.order.update({
      where: { id: order.id },
      data: { paymentStatus: 'PAID', paidAt: new Date() },
      include: orderInclude,
    });
    return toOrderDetail(paid);
  }

  async cancel(customerId: string, email: string, id: string): Promise<OrderDetail> {
    const order = await this.findOwnedOrder(customerId, id);
    if (order.status !== 'PENDING') {
      throw new ConflictException('Hanya pesanan PENDING yang dapat dibatalkan');
    }

    const cancelled = await this.retryWriteConflict(() =>
      this.prisma.$transaction(async (tx) => {
        const result = await tx.order.updateMany({
          where: { id, customerId, status: 'PENDING' },
          data: { status: 'CANCELLED' },
        });
        if (result.count === 0) {
          throw new ConflictException('Status pesanan sudah berubah');
        }
        await tx.userVoucher.updateMany({
          where: { orderId: id },
          data: { usedAt: null, orderId: null },
        });
        for (const item of order.items) {
          await tx.product.updateMany({
            where: { id: item.productId },
            data: { stock: { increment: item.qty } },
          });
          const decremented = await tx.product.updateMany({
            where: { id: item.productId, soldCount: { gte: item.qty } },
            data: { soldCount: { decrement: item.qty } },
          });
          if (decremented.count === 0) {
            await tx.product.updateMany({ where: { id: item.productId }, data: { soldCount: 0 } });
          }
        }
        return tx.order.findUniqueOrThrow({ where: { id }, include: orderInclude });
      }),
    );

    await this.sendMail(() => this.mailService.sendOrderCancellation(email, toMailOrder(cancelled)));
    return toOrderDetail(cancelled);
  }

  async expireUnpaidOrders(cutoff: Date): Promise<number> {
    const expired = await this.prisma.order.findMany({
      where: { status: 'PENDING', paymentStatus: 'UNPAID', createdAt: { lt: cutoff } },
      include: { items: { orderBy: { id: 'asc' } }, customer: { select: { email: true } } },
    });

    let cancelledCount = 0;
    for (const order of expired) {
      const cancelled = await this.retryWriteConflict(() =>
        this.prisma.$transaction(async (tx) => {
          const result = await tx.order.updateMany({
            where: { id: order.id, status: 'PENDING', paymentStatus: 'UNPAID' },
            data: { status: 'CANCELLED' },
          });
          if (result.count === 0) return false;

          await tx.userVoucher.updateMany({
            where: { orderId: order.id },
            data: { usedAt: null, orderId: null },
          });
          for (const item of order.items) {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stock: { increment: item.qty } },
            });
            const decremented = await tx.product.updateMany({
              where: { id: item.productId, soldCount: { gte: item.qty } },
              data: { soldCount: { decrement: item.qty } },
            });
            if (decremented.count === 0) {
              await tx.product.updateMany({ where: { id: item.productId }, data: { soldCount: 0 } });
            }
          }
          return true;
        }),
      );
      if (!cancelled) continue;
      cancelledCount += 1;
      await this.sendMail(() =>
        this.mailService.sendOrderCancellation(
          order.customer.email,
          toMailOrder({ ...order, status: 'CANCELLED' as const }),
        ),
      );
    }
    return cancelledCount;
  }

  async listSellerOrders(
    sellerId: string,
    query: QuerySellerOrdersDto,
  ): Promise<PaginatedSellerOrders> {
    const where: Prisma.OrderWhereInput = { items: { some: { sellerId } } };
    if (query.status) {
      where.status = query.status;
    }

    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: { items: { where: { sellerId }, select: { qty: true, lineTotal: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (query.page - 1) * query.limit,
        take: query.limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return {
      data: orders.map(toSellerOrderSummary),
      meta: {
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }

  async findSellerOrder(sellerId: string, id: string): Promise<SellerOrderDetail> {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { items: { orderBy: { id: 'asc' } } },
    });
    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }
    if (!order.items.some((item) => item.sellerId === sellerId)) {
      throw new ForbiddenException('Pesanan tidak memuat produk Anda');
    }
    return toSellerOrderDetail(order, sellerId);
  }

  async updateStatus(
    sellerId: string,
    id: string,
    dto: UpdateOrderStatusDto,
  ): Promise<SellerOrderDetail> {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        items: { orderBy: { id: 'asc' } },
        customer: { select: { email: true } },
      },
    });
    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }
    if (!order.items.some((item) => item.sellerId === sellerId)) {
      throw new ForbiddenException('Pesanan tidak memuat produk Anda');
    }
    if (!isAllowedTransition(order.status, dto.status)) {
      throw new ConflictException('Transisi status pesanan tidak diizinkan');
    }

    const currentStatus = order.status;
    const updated = await this.retryWriteConflict(() =>
      this.prisma.$transaction(async (tx) => {
        const result = await tx.order.updateMany({
          where: { id, status: currentStatus },
          data: { status: dto.status },
        });
        if (result.count === 0) {
          throw new ConflictException('Status pesanan sudah berubah');
        }
        if (dto.status === 'CANCELLED') {
          await tx.userVoucher.updateMany({
            where: { orderId: id },
            data: { usedAt: null, orderId: null },
          });
          for (const item of order.items) {
            await tx.product.updateMany({
              where: { id: item.productId },
              data: { stock: { increment: item.qty } },
            });
            const decremented = await tx.product.updateMany({
              where: { id: item.productId, soldCount: { gte: item.qty } },
              data: { soldCount: { decrement: item.qty } },
            });
            if (decremented.count === 0) {
              await tx.product.updateMany({ where: { id: item.productId }, data: { soldCount: 0 } });
            }
          }
        }
        return tx.order.findUniqueOrThrow({ where: { id }, include: orderInclude });
      }),
    );

    await this.sendMail(() =>
      this.mailService.sendOrderStatusUpdate(order.customer.email, {
        ...toMailOrder(updated),
        status: updated.status,
      }),
    );
    return toSellerOrderDetail(updated, sellerId);
  }

  private async checkout(customerId: string, dto: CreateOrderDto): Promise<OrderWithItems> {
    for (let attempt = 0; attempt < MAX_ORDER_NUMBER_ATTEMPTS; attempt += 1) {
      const orderNumber = generateOrderNumber();
      try {
        return await this.prisma.$transaction((tx) => this.placeOrder(tx, customerId, dto, orderNumber));
      } catch (error) {
        if (isUniqueViolation(error)) {
          continue;
        }
        throw error;
      }
    }
    throw new ConflictException('Gagal membuat nomor pesanan unik');
  }

  private async placeOrder(
    tx: Prisma.TransactionClient,
    customerId: string,
    dto: CreateOrderDto,
    orderNumber: string,
  ): Promise<OrderWithItems> {
    const cart = await tx.cart.findUnique({
      where: { customerId },
      include: {
        items: {
          include: {
            product: {
              include: { seller: { select: { storeCity: true, storeProvince: true } } },
            },
          },
          orderBy: { id: 'asc' },
        },
      },
    });
    if (!cart || cart.items.length === 0) {
      throw new BadRequestException('Keranjang kosong');
    }

    const subtotal = cart.items.reduce((sum, item) => sum + item.product.price * item.qty, 0);

    const bySeller = new Map<string, ShippingSellerInput>();
    for (const item of cart.items) {
      const existing = bySeller.get(item.product.sellerId) ?? {
        sellerId: item.product.sellerId,
        sellerName: '',
        storeCity: item.product.seller.storeCity,
        storeProvince: item.product.seller.storeProvince,
        itemCount: 0,
        subtotal: 0,
      };
      existing.itemCount += item.qty;
      existing.subtotal += item.product.price * item.qty;
      bySeller.set(item.product.sellerId, existing);
    }
    const shippingQuote = this.shippingService.quoteGroups([...bySeller.values()], dto.shippingCity);

    let discount = 0;
    let voucherCode: string | null = null;
    let voucherScope: VoucherScope | null = null;
    if (dto.userVoucherId) {
      const userVoucher = await tx.userVoucher.findUnique({
        where: { id: dto.userVoucherId },
        include: {
          voucher: { select: { code: true, scope: true, discountAmount: true, isActive: true } },
        },
      });
      if (!userVoucher || userVoucher.userId !== customerId) {
        throw new BadRequestException('Voucher tidak ditemukan');
      }
      if (!userVoucher.voucher.isActive) {
        throw new BadRequestException('Voucher tidak aktif');
      }
      if (userVoucher.usedAt) {
        throw new ConflictException('Voucher sudah digunakan');
      }
      if (userVoucher.expiresAt.getTime() <= Date.now()) {
        throw new BadRequestException('Voucher sudah kedaluwarsa');
      }
      voucherScope = userVoucher.voucher.scope;
      discount =
        voucherScope === 'PRODUCT'
          ? Math.min(userVoucher.voucher.discountAmount, subtotal)
          : Math.min(userVoucher.voucher.discountAmount, shippingQuote.shippingCost);
      voucherCode = userVoucher.voucher.code;
    }

    const order = await tx.order.create({
      data: {
        orderNumber,
        customerId,
        subtotal,
        shippingCost: shippingQuote.shippingCost,
        discount,
        voucherCode,
        voucherScope,
        total: subtotal + shippingQuote.shippingCost - discount,
        shippingName: dto.shippingName,
        shippingPhone: dto.shippingPhone,
        shippingAddress: dto.shippingAddress,
        shippingCity: dto.shippingCity,
        shippingPostalCode: dto.shippingPostalCode,
        shippingLatitude: dto.shippingLatitude ?? null,
        shippingLongitude: dto.shippingLongitude ?? null,
        paymentMethod: dto.paymentMethod ?? 'BANK_TRANSFER',
        estimatedDaysMin: shippingQuote.estimatedDaysMin,
        estimatedDaysMax: shippingQuote.estimatedDaysMax,
        items: {
          create: cart.items.map((item) => ({
            productId: item.productId,
            sellerId: item.product.sellerId,
            productNameSnapshot: item.product.name,
            unitPriceSnapshot: item.product.price,
            qty: item.qty,
            lineTotal: item.product.price * item.qty,
          })),
        },
      },
      include: orderInclude,
    });

    if (dto.userVoucherId) {
      const claimed = await tx.userVoucher.updateMany({
        where: {
          id: dto.userVoucherId,
          userId: customerId,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { usedAt: new Date(), orderId: order.id },
      });
      if (claimed.count === 0) {
        throw new ConflictException('Voucher tidak valid atau sudah digunakan');
      }
    }

    for (const item of cart.items) {
      const result = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.qty } },
        data: { stock: { decrement: item.qty }, soldCount: { increment: item.qty } },
      });
      if (result.count === 0) {
        throw new BadRequestException(`Stok ${item.product.name} tidak cukup`);
      }
    }

    await tx.cartItem.deleteMany({ where: { cartId: cart.id } });
    return order;
  }

  private async findOwnedOrder(customerId: string, id: string): Promise<OrderWithItems> {
    const order = await this.prisma.order.findUnique({ where: { id }, include: orderInclude });
    if (!order) {
      throw new NotFoundException('Pesanan tidak ditemukan');
    }
    if (order.customerId !== customerId) {
      throw new ForbiddenException('Pesanan bukan milik Anda');
    }
    return order;
  }

  private async notifySellersOnNewOrder(order: OrderWithItems): Promise<void> {
    try {
      const itemsBySeller = new Map<string, MailOrderItem[]>();
      for (const item of order.items) {
        const items = itemsBySeller.get(item.sellerId) ?? [];
        items.push({
          productName: item.productNameSnapshot,
          qty: item.qty,
          lineTotal: item.lineTotal,
        });
        itemsBySeller.set(item.sellerId, items);
      }

      const sellers = await this.prisma.user.findMany({
        where: { id: { in: [...itemsBySeller.keys()] } },
        select: { id: true, email: true },
      });
      for (const seller of sellers) {
        await this.sendMail(() =>
          this.mailService.sendNewOrderToSeller(seller.email, {
            orderNumber: order.orderNumber,
            customerName: order.shippingName,
            items: itemsBySeller.get(seller.id) ?? [],
          }),
        );
      }
    } catch (error) {
      this.logger.warn(
        `Notifikasi order baru ke seller gagal: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }
  }

  private async retryWriteConflict<T>(operation: () => Promise<T>): Promise<T> {
    for (let attempt = 1; ; attempt += 1) {
      try {
        return await operation();
      } catch (error) {
        if (attempt >= MAX_WRITE_CONFLICT_ATTEMPTS || !isWriteConflict(error)) {
          throw error;
        }
      }
    }
  }

  private async sendMail(send: () => Promise<void>): Promise<void> {
    try {
      await send();
    } catch (error) {
      this.logger.warn(
        `Email pesanan gagal dikirim: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}

function toMailOrder(order: OrderWithItems): MailOrder {
  return {
    orderNumber: order.orderNumber,
    total: order.total,
    shippingName: order.shippingName,
    items: order.items.map((item) => ({
      productName: item.productNameSnapshot,
      qty: item.qty,
      lineTotal: item.lineTotal,
    })),
  };
}

function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

function isWriteConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034';
}
