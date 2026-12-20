import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { Role } from '../src/generated/prisma/client';
import { MailService } from '../src/mail/mail.service';
import { OrdersService } from '../src/orders/orders.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { ReportsService } from '../src/reports/reports.service';
import { weeklyReportWeekKey } from '../src/reports/reports.scheduler';

const PASSWORD = 'Password123';
const server = () => request(app.getHttpServer());
const HOUR = 60 * 60 * 1000;

let app: INestApplication;
let prisma: PrismaService;
let seller: { token: string; id: string; email: string };
let customer: { token: string; id: string; email: string };
let categoryId: string;
let productA: { id: string; name: string };
let productLow: { id: string; name: string; sku: string };
let summarySpy: jest.SpyInstance;
let cancellationSpy: jest.SpyInstance;

async function register(role: Role): Promise<{ token: string; id: string; email: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@report.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string, email };
}

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

async function seedOrder(input: {
  status?: 'PENDING' | 'PROCESSING' | 'DELIVERED' | 'CANCELLED';
  paymentStatus?: 'UNPAID' | 'PAID';
  createdAt?: Date;
  items: Array<{ productId: string; qty: number; unitPrice: number }>;
}) {
  return prisma.order.create({
    data: {
      orderNumber: `ORD-RPT-${randomUUID().slice(0, 8)}`,
      customerId: customer.id,
      status: input.status ?? 'PENDING',
      paymentStatus: input.paymentStatus ?? 'UNPAID',
      subtotal: input.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0),
      total: input.items.reduce((sum, item) => sum + item.qty * item.unitPrice, 0),
      shippingName: 'Pembeli Uji',
      shippingPhone: '081234567890',
      shippingAddress: 'Jl. Merdeka No. 1',
      shippingCity: 'Surabaya',
      shippingPostalCode: '60111',
      createdAt: input.createdAt,
      items: {
        create: input.items.map((item) => ({
          productId: item.productId,
          sellerId: seller.id,
          productNameSnapshot: 'Produk Uji',
          unitPriceSnapshot: item.unitPrice,
          qty: item.qty,
          lineTotal: item.qty * item.unitPrice,
        })),
      },
    },
  });
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  prisma = app.get(PrismaService);

  seller = await register(Role.SELLER);
  customer = await register(Role.CUSTOMER);
});

beforeEach(async () => {
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.review.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.userVoucher.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.voucherDefinition.deleteMany();

  const category = await prisma.category.create({
    data: { name: 'Elektronik', slug: `elektronik-${randomUUID().slice(0, 6)}` },
  });
  categoryId = category.id;
  const first = await prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId,
      name: 'Produk Utama',
      slug: `produk-utama-${randomUUID().slice(0, 8)}`,
      description: 'Deskripsi',
      price: 50000,
      stock: 20,
      sku: `RPT-A-${randomUUID().slice(0, 6).toUpperCase()}`,
    },
  });
  productA = { id: first.id, name: first.name };
  const low = await prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId,
      name: 'Produk Stok Menipis',
      slug: `produk-low-${randomUUID().slice(0, 8)}`,
      description: 'Deskripsi',
      price: 10000,
      stock: 3,
      sku: `RPT-L-${randomUUID().slice(0, 6).toUpperCase()}`,
    },
  });
  productLow = { id: low.id, name: low.name, sku: low.sku };

  const mailService = app.get(MailService);
  summarySpy = jest.spyOn(mailService, 'sendWeeklySalesSummary').mockResolvedValue(undefined);
  cancellationSpy = jest.spyOn(mailService, 'sendOrderCancellation').mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
});

describe('Ringkasan penjualan mingguan', () => {
  it('POST /api/seller/reports/weekly-summary mengirim ringkasan 7 hari terakhir (tanpa CANCELED/order lama)', async () => {
    const now = Date.now();
    await seedOrder({
      status: 'PROCESSING',
      createdAt: new Date(now - HOUR),
      items: [{ productId: productA.id, qty: 2, unitPrice: 50000 }],
    });
    await seedOrder({
      status: 'DELIVERED',
      createdAt: new Date(now - 2 * HOUR),
      items: [{ productId: productLow.id, qty: 1, unitPrice: 10000 }],
    });
    await seedOrder({
      status: 'CANCELLED',
      createdAt: new Date(now - HOUR),
      items: [{ productId: productA.id, qty: 5, unitPrice: 50000 }],
    });
    await seedOrder({
      status: 'DELIVERED',
      createdAt: new Date(now - 10 * 24 * HOUR),
      items: [{ productId: productA.id, qty: 4, unitPrice: 50000 }],
    });

    await server().post('/api/seller/reports/weekly-summary').expect(401);
    await server()
      .post('/api/seller/reports/weekly-summary')
      .set(bearer(customer.token))
      .expect(403);

    const res = await server()
      .post('/api/seller/reports/weekly-summary')
      .set(bearer(seller.token))
      .expect(201);
    expect(res.body.message).toContain('Ringkasan penjualan mingguan');
    expect(res.body.summary).toMatchObject({
      sellerName: 'Pengguna SELLER',
      revenue: 110000,
      orderCount: 2,
      topProducts: [
        { name: 'Produk Utama', qty: 2, revenue: 100000 },
        { name: 'Produk Stok Menipis', qty: 1, revenue: 10000 },
      ],
      lowStock: expect.arrayContaining([
        expect.objectContaining({ name: productLow.name, sku: productLow.sku, stock: 3 }),
      ]),
    });
    expect(summarySpy).toHaveBeenCalledWith(seller.email, expect.objectContaining({ revenue: 110000 }));
  });

  it('sendWeeklySummaries mengirim ke semua seller dan weeklyReportWeekKey hanya Senin 08.00–08.19 WIB', async () => {
    const sent = await app.get(ReportsService).sendWeeklySummaries(new Date());
    expect(sent).toBeGreaterThanOrEqual(1);
    expect(summarySpy).toHaveBeenCalledWith(seller.email, expect.objectContaining({ revenue: 0, orderCount: 0 }));

    expect(weeklyReportWeekKey(new Date('2026-12-19T01:05:00.000Z'))).toBeNull();
    expect(weeklyReportWeekKey(new Date('2026-12-21T01:05:00.000Z'))).toBe('2026-12-21');
    expect(weeklyReportWeekKey(new Date('2026-12-21T02:05:00.000Z'))).toBeNull();
    expect(weeklyReportWeekKey(new Date('2026-12-22T01:05:00.000Z'))).toBeNull();
  });
});

describe('Auto-cancel pesanan UNPAID', () => {
  it('membatalkan order UNPAID kedaluwarsa, mengembalikan stok/soldCount/voucher, dan mengirim email', async () => {
    const product = await prisma.product.update({
      where: { id: productA.id },
      data: { stock: 5, soldCount: 10 },
    });
    const oldUnpaid = await seedOrder({
      status: 'PENDING',
      paymentStatus: 'UNPAID',
      createdAt: new Date(Date.now() - 25 * HOUR),
      items: [{ productId: product.id, qty: 2, unitPrice: 50000 }],
    });
    const recentUnpaid = await seedOrder({
      status: 'PENDING',
      paymentStatus: 'UNPAID',
      createdAt: new Date(Date.now() - HOUR),
      items: [{ productId: product.id, qty: 1, unitPrice: 50000 }],
    });
    const oldPaid = await seedOrder({
      status: 'PENDING',
      paymentStatus: 'PAID',
      createdAt: new Date(Date.now() - 25 * HOUR),
      items: [{ productId: product.id, qty: 1, unitPrice: 50000 }],
    });

    const definition = await prisma.voucherDefinition.create({
      data: {
        code: `VCR-${randomUUID().slice(0, 6)}`,
        title: 'Voucher Uji',
        discountAmount: 5000,
        validDays: 7,
      },
    });
    const userVoucher = await prisma.userVoucher.create({
      data: {
        userId: customer.id,
        voucherId: definition.id,
        expiresAt: new Date(Date.now() + 7 * 24 * HOUR),
        usedAt: new Date(),
        orderId: oldUnpaid.id,
      },
    });

    const ordersService = app.get(OrdersService);
    const cutoff = new Date(Date.now() - 24 * HOUR);
    expect(await ordersService.expireUnpaidOrders(cutoff)).toBe(1);
    expect(await ordersService.expireUnpaidOrders(cutoff)).toBe(0);

    const [storedOld, storedRecent, storedPaid, storedProduct, storedVoucher] = await Promise.all([
      prisma.order.findUniqueOrThrow({ where: { id: oldUnpaid.id } }),
      prisma.order.findUniqueOrThrow({ where: { id: recentUnpaid.id } }),
      prisma.order.findUniqueOrThrow({ where: { id: oldPaid.id } }),
      prisma.product.findUniqueOrThrow({ where: { id: product.id } }),
      prisma.userVoucher.findUniqueOrThrow({ where: { id: userVoucher.id } }),
    ]);
    expect(storedOld.status).toBe('CANCELLED');
    expect(storedRecent.status).toBe('PENDING');
    expect(storedPaid.status).toBe('PENDING');
    expect(storedProduct.stock).toBe(7);
    expect(storedProduct.soldCount).toBe(8);
    expect(storedVoucher.usedAt).toBeNull();
    expect(storedVoucher.orderId).toBeNull();
    expect(cancellationSpy).toHaveBeenCalledWith(
      customer.email,
      expect.objectContaining({ orderNumber: oldUnpaid.orderNumber }),
    );
  });
});
