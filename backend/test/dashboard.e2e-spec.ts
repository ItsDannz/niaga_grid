import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { OrderStatus, Prisma, Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';

const PASSWORD = 'Password123';
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

const server = () => request(app.getHttpServer());

let app: INestApplication;
let prisma: PrismaService;
let seller: { token: string; id: string; email: string };
let otherSeller: { token: string; id: string };
let customer: { token: string; id: string };
let categoryId: string;
let seq = 0;

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

function monthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function startOfDay(date: Date): Date {
  const copy = new Date(date.getTime());
  copy.setHours(0, 0, 0, 0);
  return copy;
}

function startOfMonday(date: Date): Date {
  const copy = startOfDay(date);
  copy.setDate(copy.getDate() - ((copy.getDay() + 6) % 7));
  return copy;
}

function todayMoment(now: Date): Date {
  return new Date(Math.min(now.getTime(), startOfDay(now).getTime() + 60_000));
}

async function register(role: Role): Promise<{ token: string; id: string; email: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@dashboard.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string, email };
}

interface SeededProduct {
  id: string;
  name: string;
  sku: string;
  price: number;
}

async function seedProduct(
  sellerId: string,
  overrides: Partial<Prisma.ProductUncheckedCreateInput> = {},
): Promise<SeededProduct> {
  seq += 1;
  return prisma.product.create({
    data: {
      sellerId,
      categoryId,
      name: `Produk ${seq}`,
      slug: `produk-${seq}-${randomUUID().slice(0, 6)}`,
      description: `Deskripsi ${seq}`,
      price: 1000,
      stock: 20,
      sku: `SKU-${seq}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...overrides,
    },
    select: { id: true, name: true, sku: true, price: true },
  });
}

interface SeedItem {
  productId: string;
  sellerId: string;
  qty: number;
  unitPrice: number;
}

async function seedOrder(options: {
  items: SeedItem[];
  status?: OrderStatus;
  createdAt: Date;
}): Promise<{ id: string }> {
  const total = options.items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  return prisma.order.create({
    data: {
      orderNumber: `ORD-${randomUUID()}`,
      customerId: customer.id,
      status: options.status ?? OrderStatus.PENDING,
      subtotal: total,
      total,
      shippingName: 'Siti Rahma',
      shippingPhone: '+62 812-3456-7890',
      shippingAddress: 'Jl. Merdeka No. 1',
      shippingCity: 'Surabaya',
      shippingPostalCode: '60111',
      createdAt: options.createdAt,
      items: {
        create: options.items.map((item) => ({
          productId: item.productId,
          sellerId: item.sellerId,
          productNameSnapshot: `Snapshot ${item.productId}`,
          unitPriceSnapshot: item.unitPrice,
          qty: item.qty,
          lineTotal: item.unitPrice * item.qty,
        })),
      },
    },
    select: { id: true },
  });
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  prisma = app.get(PrismaService);

  seller = await register(Role.SELLER);
  otherSeller = await register(Role.SELLER);
  customer = await register(Role.CUSTOMER);
});

beforeEach(async () => {
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.cart.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();

  const category = await prisma.category.create({
    data: { name: `Kategori ${randomUUID().slice(0, 4)}`, slug: `kategori-${randomUUID()}` },
  });
  categoryId = category.id;
});

afterAll(async () => {
  await app.close();
});

describe('GET /api/seller/dashboard', () => {
  it('menghitung revenue & orderCount per periode hanya dari item seller non-CANCELLED', async () => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const weekStart = startOfMonday(now);
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);

    const productA = await seedProduct(seller.id, { price: 10000 });
    const productB = await seedProduct(seller.id, { price: 5000 });
    const otherProduct = await seedProduct(otherSeller.id, { price: 1000 });

    await seedOrder({
      createdAt: todayMoment(now),
      items: [
        { productId: productA.id, sellerId: seller.id, qty: 2, unitPrice: 10000 },
        { productId: productB.id, sellerId: seller.id, qty: 1, unitPrice: 5000 },
      ],
    });

    await seedOrder({
      createdAt: todayMoment(now),
      status: OrderStatus.CANCELLED,
      items: [{ productId: productA.id, sellerId: seller.id, qty: 10, unitPrice: 10000 }],
    });

    await seedOrder({
      createdAt: todayMoment(now),
      items: [{ productId: otherProduct.id, sellerId: otherSeller.id, qty: 100, unitPrice: 1000 }],
    });

    let weekAmount = 0;
    let weekOrders = 0;
    if (weekStart.getTime() < todayStart.getTime()) {
      await seedOrder({
        createdAt: new Date(weekStart.getTime() + HOUR_MS),
        items: [{ productId: productB.id, sellerId: seller.id, qty: 3, unitPrice: 5000 }],
      });
      weekAmount = 15000;
      weekOrders = 1;
    }

    let monthAmount = 0;
    let monthOrders = 0;
    if (monthStart.getTime() < weekStart.getTime()) {
      await seedOrder({
        createdAt: new Date(monthStart.getTime() + HOUR_MS),
        items: [{ productId: productA.id, sellerId: seller.id, qty: 1, unitPrice: 10000 }],
      });
      monthAmount = 10000;
      monthOrders = 1;
    }

    const res = await server().get('/api/seller/dashboard').set(bearer(seller.token)).expect(200);

    expect(res.body.revenue).toEqual({
      today: 25000,
      thisWeek: 25000 + weekAmount,
      thisMonth: 25000 + weekAmount + monthAmount,
    });
    expect(res.body.orderCount).toEqual({
      today: 1,
      thisWeek: 1 + weekOrders,
      thisMonth: 1 + weekOrders + monthOrders,
    });
    expect(res.body.orderStatusBreakdown).toEqual([
      { status: 'PENDING', count: 1 + weekOrders + monthOrders },
      { status: 'PROCESSING', count: 0 },
      { status: 'SHIPPED', count: 0 },
      { status: 'DELIVERED', count: 0 },
      { status: 'CANCELLED', count: 1 },
    ]);
  });

  it('mengembalikan maksimal 5 produk terlaris dengan tie-break qty, revenue, lalu productId', async () => {
    const at = new Date(Date.now() - 100 * DAY_MS);
    const productA = await seedProduct(seller.id, { price: 1000 });
    const productB = await seedProduct(seller.id, { price: 500 });
    const productC = await seedProduct(seller.id, { price: 1000 });
    const productD = await seedProduct(seller.id, { price: 1000 });
    const productE = await seedProduct(seller.id, { price: 1000 });
    const productF = await seedProduct(seller.id, { price: 1000 });
    const cancelledProduct = await seedProduct(seller.id, { price: 1000 });
    const otherProduct = await seedProduct(otherSeller.id, { price: 1000 });

    await seedOrder({
      createdAt: at,
      items: [
        { productId: productA.id, sellerId: seller.id, qty: 10, unitPrice: 1000 },
        { productId: productB.id, sellerId: seller.id, qty: 10, unitPrice: 500 },
        { productId: productC.id, sellerId: seller.id, qty: 8, unitPrice: 1000 },
        { productId: productD.id, sellerId: seller.id, qty: 8, unitPrice: 1000 },
        { productId: productE.id, sellerId: seller.id, qty: 7, unitPrice: 1000 },
        { productId: productF.id, sellerId: seller.id, qty: 6, unitPrice: 1000 },
      ],
    });
    await seedOrder({
      createdAt: at,
      status: OrderStatus.CANCELLED,
      items: [{ productId: cancelledProduct.id, sellerId: seller.id, qty: 99, unitPrice: 1000 }],
    });
    await seedOrder({
      createdAt: at,
      items: [{ productId: otherProduct.id, sellerId: otherSeller.id, qty: 99, unitPrice: 1000 }],
    });

    const tieBreak = [productC, productD]
      .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
      .map((product) => ({
        productId: product.id,
        name: product.name,
        sku: product.sku,
        qtySold: 8,
        revenue: 8000,
      }));

    const res = await server().get('/api/seller/dashboard').set(bearer(seller.token)).expect(200);

    expect(res.body.topProducts).toHaveLength(5);
    expect(res.body.topProducts).toEqual([
      {
        productId: productA.id,
        name: productA.name,
        sku: productA.sku,
        qtySold: 10,
        revenue: 10000,
      },
      {
        productId: productB.id,
        name: productB.name,
        sku: productB.sku,
        qtySold: 10,
        revenue: 5000,
      },
      ...tieBreak,
      {
        productId: productE.id,
        name: productE.name,
        sku: productE.sku,
        qtySold: 7,
        revenue: 7000,
      },
    ]);
  });

  it('mendaftar produk low-stock (< 10) milik seller terurut stok menaik dengan thumbnail pertama', async () => {
    const empty = await seedProduct(seller.id, { name: 'Stok Habis', stock: 0 });
    const low = await seedProduct(seller.id, { name: 'Stok Menipis', stock: 5 });
    const almost = await seedProduct(seller.id, { name: 'Hampir Batas', stock: 9 });
    await seedProduct(seller.id, { name: 'Stok Aman', stock: 10 });
    await seedProduct(seller.id, { name: 'Stok Banyak', stock: 50 });
    await seedProduct(otherSeller.id, { name: 'Milik Seller Lain', stock: 1 });

    await prisma.productImage.create({
      data: { productId: low.id, path: '/api/uploads/second.jpg', alt: 'kedua', order: 1 },
    });
    await prisma.productImage.create({
      data: { productId: low.id, path: '/api/uploads/first.jpg', alt: 'pertama', order: 0 },
    });

    const res = await server().get('/api/seller/dashboard').set(bearer(seller.token)).expect(200);

    expect(res.body.lowStockProducts).toEqual([
      { id: empty.id, name: empty.name, sku: empty.sku, stock: 0, thumbnail: null },
      {
        id: low.id,
        name: low.name,
        sku: low.sku,
        stock: 5,
        thumbnail: '/api/uploads/first.jpg',
      },
      { id: almost.id, name: almost.name, sku: almost.sku, stock: 9, thumbnail: null },
    ]);
  });

  it('menghitung breakdown untuk kelima status termasuk CANCELLED dan order berisi item seller', async () => {
    const product = await seedProduct(seller.id);
    const otherProduct = await seedProduct(otherSeller.id);
    const at = todayMoment(new Date());

    for (const status of [
      OrderStatus.PENDING,
      OrderStatus.PENDING,
      OrderStatus.PROCESSING,
      OrderStatus.DELIVERED,
      OrderStatus.CANCELLED,
    ]) {
      await seedOrder({
        createdAt: at,
        status,
        items: [{ productId: product.id, sellerId: seller.id, qty: 1, unitPrice: product.price }],
      });
    }

    await seedOrder({
      createdAt: at,
      status: OrderStatus.SHIPPED,
      items: [
        { productId: product.id, sellerId: seller.id, qty: 1, unitPrice: product.price },
        { productId: otherProduct.id, sellerId: otherSeller.id, qty: 1, unitPrice: 1000 },
      ],
    });

    await seedOrder({
      createdAt: at,
      items: [{ productId: otherProduct.id, sellerId: otherSeller.id, qty: 1, unitPrice: 1000 }],
    });

    const res = await server().get('/api/seller/dashboard').set(bearer(seller.token)).expect(200);

    expect(res.body.orderStatusBreakdown).toEqual([
      { status: 'PENDING', count: 2 },
      { status: 'PROCESSING', count: 1 },
      { status: 'SHIPPED', count: 1 },
      { status: 'DELIVERED', count: 1 },
      { status: 'CANCELLED', count: 1 },
    ]);
  });

  it('mengembalikan nol dan daftar kosong saat seller belum punya penjualan', async () => {
    const otherProduct = await seedProduct(otherSeller.id);
    await seedOrder({
      createdAt: todayMoment(new Date()),
      items: [{ productId: otherProduct.id, sellerId: otherSeller.id, qty: 5, unitPrice: 1000 }],
    });
    await seedProduct(seller.id, { stock: 20 });

    const res = await server().get('/api/seller/dashboard').set(bearer(seller.token)).expect(200);

    expect(res.body.revenue).toEqual({ today: 0, thisWeek: 0, thisMonth: 0 });
    expect(res.body.orderCount).toEqual({ today: 0, thisWeek: 0, thisMonth: 0 });
    expect(res.body.topProducts).toEqual([]);
    expect(res.body.lowStockProducts).toEqual([]);
    expect(res.body.orderStatusBreakdown).toEqual([
      { status: 'PENDING', count: 0 },
      { status: 'PROCESSING', count: 0 },
      { status: 'SHIPPED', count: 0 },
      { status: 'DELIVERED', count: 0 },
      { status: 'CANCELLED', count: 0 },
    ]);
  });
});

describe('GET /api/seller/dashboard/trend', () => {
  it('range day menghasilkan 7 bucket menaik dengan celah 0 dan order unik per hari', async () => {
    const now = new Date();
    const todayStart = startOfDay(now);
    const today = todayMoment(now);
    const yesterday = new Date(todayStart.getTime() - 12 * HOUR_MS);

    const productA = await seedProduct(seller.id, { price: 10000 });
    const productB = await seedProduct(seller.id, { price: 5000 });
    const otherProduct = await seedProduct(otherSeller.id, { price: 1000 });

    await seedOrder({
      createdAt: today,
      items: [
        { productId: productA.id, sellerId: seller.id, qty: 2, unitPrice: 10000 },
        { productId: productB.id, sellerId: seller.id, qty: 1, unitPrice: 5000 },
      ],
    });
    await seedOrder({
      createdAt: yesterday,
      items: [{ productId: productA.id, sellerId: seller.id, qty: 1, unitPrice: 10000 }],
    });
    await seedOrder({
      createdAt: today,
      status: OrderStatus.CANCELLED,
      items: [{ productId: productA.id, sellerId: seller.id, qty: 50, unitPrice: 10000 }],
    });
    await seedOrder({
      createdAt: today,
      items: [{ productId: otherProduct.id, sellerId: otherSeller.id, qty: 50, unitPrice: 1000 }],
    });

    await seedOrder({
      createdAt: new Date(todayStart.getTime() - 10 * DAY_MS),
      items: [{ productId: productA.id, sellerId: seller.id, qty: 3, unitPrice: 10000 }],
    });

    const res = await server()
      .get('/api/seller/dashboard/trend?range=day')
      .set(bearer(seller.token))
      .expect(200);

    expect(res.body.range).toBe('day');
    expect(res.body.points).toHaveLength(7);
    expect(res.body.points.map((point: { bucket: string }) => point.bucket)).toEqual(
      [...res.body.points.map((point: { bucket: string }) => point.bucket)].sort(),
    );
    expect(res.body.points[6].bucket).toBe(dayKey(now));

    const byBucket = new Map(
      res.body.points.map((point: { bucket: string }) => [point.bucket, point]),
    );
    expect(byBucket.get(dayKey(now))).toEqual({
      bucket: dayKey(now),
      revenue: 25000,
      orderCount: 1,
    });
    expect(byBucket.get(dayKey(yesterday))).toEqual({
      bucket: dayKey(yesterday),
      revenue: 10000,
      orderCount: 1,
    });

    const filled = res.body.points.filter(
      (point: { bucket: string }) =>
        point.bucket !== dayKey(now) && point.bucket !== dayKey(yesterday),
    );
    expect(filled).toHaveLength(5);
    for (const point of filled) {
      expect(point).toEqual({ bucket: point.bucket, revenue: 0, orderCount: 0 });
    }
  });

  it('range week menghasilkan 8 bucket Senin menaik', async () => {
    const now = new Date();
    const monday = startOfMonday(now);
    const product = await seedProduct(seller.id, { price: 7000 });

    await seedOrder({
      createdAt: todayMoment(now),
      items: [{ productId: product.id, sellerId: seller.id, qty: 2, unitPrice: 7000 }],
    });
    await seedOrder({
      createdAt: new Date(monday.getTime() - 7 * DAY_MS + HOUR_MS),
      items: [{ productId: product.id, sellerId: seller.id, qty: 1, unitPrice: 7000 }],
    });

    await seedOrder({
      createdAt: new Date(monday.getTime() - 10 * 7 * DAY_MS),
      items: [{ productId: product.id, sellerId: seller.id, qty: 5, unitPrice: 7000 }],
    });

    const res = await server()
      .get('/api/seller/dashboard/trend?range=week')
      .set(bearer(seller.token))
      .expect(200);

    expect(res.body.range).toBe('week');
    expect(res.body.points).toHaveLength(8);
    expect(res.body.points[7].bucket).toBe(dayKey(monday));
    expect(res.body.points[6].bucket).toBe(dayKey(new Date(monday.getTime() - 7 * DAY_MS)));
    expect(res.body.points[7]).toEqual({
      bucket: dayKey(monday),
      revenue: 14000,
      orderCount: 1,
    });
    expect(res.body.points[6]).toEqual({
      bucket: dayKey(new Date(monday.getTime() - 7 * DAY_MS)),
      revenue: 7000,
      orderCount: 1,
    });
  });

  it('range month menghasilkan 12 bucket bulanan menaik dan mengabaikan order di luar jendela', async () => {
    const now = new Date();
    const twoMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 15, 12, 0, 0, 0);
    const product = await seedProduct(seller.id, { price: 3000 });

    await seedOrder({
      createdAt: twoMonthsAgo,
      items: [{ productId: product.id, sellerId: seller.id, qty: 4, unitPrice: 3000 }],
    });
    await seedOrder({
      createdAt: new Date(now.getTime() - 400 * DAY_MS),
      items: [{ productId: product.id, sellerId: seller.id, qty: 100, unitPrice: 3000 }],
    });

    const res = await server()
      .get('/api/seller/dashboard/trend?range=month')
      .set(bearer(seller.token))
      .expect(200);

    expect(res.body.range).toBe('month');
    expect(res.body.points).toHaveLength(12);
    expect(res.body.points[11].bucket).toBe(monthKey(now));
    expect(res.body.points.map((point: { bucket: string }) => point.bucket)).toEqual(
      [...res.body.points.map((point: { bucket: string }) => point.bucket)].sort(),
    );

    const byBucket = new Map(
      res.body.points.map((point: { bucket: string }) => [point.bucket, point]),
    );
    expect(byBucket.get(monthKey(twoMonthsAgo))).toEqual({
      bucket: monthKey(twoMonthsAgo),
      revenue: 12000,
      orderCount: 1,
    });
    const totalRevenue = res.body.points.reduce(
      (sum: number, point: { revenue: number }) => sum + point.revenue,
      0,
    );
    expect(totalRevenue).toBe(12000);
  });
});

describe('Auth & validasi dashboard', () => {
  it('menolak tanpa token dengan 401 pada kedua endpoint', async () => {
    await server().get('/api/seller/dashboard').expect(401);
    await server().get('/api/seller/dashboard/trend?range=day').expect(401);
  });

  it('menolak role CUSTOMER dengan 403 pada kedua endpoint', async () => {
    await server().get('/api/seller/dashboard').set(bearer(customer.token)).expect(403);
    await server()
      .get('/api/seller/dashboard/trend?range=week')
      .set(bearer(customer.token))
      .expect(403);
  });

  it.each([
    ['range kosong', '/api/seller/dashboard/trend'],
    ['range tidak dikenal', '/api/seller/dashboard/trend?range=year'],
    ['range kosong string', '/api/seller/dashboard/trend?range='],
    ['properti asing', '/api/seller/dashboard/trend?range=day&page=1'],
  ])('menolak %s dengan 400', async (_label, url) => {
    await server().get(url).set(bearer(seller.token)).expect(400);
  });

  it('mengembalikan format error standar tanpa membocorkan detail internal', async () => {
    const res = await server()
      .get('/api/seller/dashboard/trend?range=year')
      .set(bearer(seller.token))
      .expect(400);

    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        message: expect.anything(),
        error: expect.any(String),
        path: expect.stringContaining('/api/seller/dashboard/trend'),
        timestamp: expect.any(String),
      }),
    );
    expect(JSON.stringify(res.body)).not.toMatch(/passwordHash|tokenHash/i);
  });
});
