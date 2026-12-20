import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { OrderStatus, Prisma, Role } from '../src/generated/prisma/client';
import { MailService } from '../src/mail/mail.service';
import { PrismaService } from '../src/prisma/prisma.service';

const PASSWORD = 'Password123';
const server = () => request(app.getHttpServer());

let app: INestApplication;
let prisma: PrismaService;
let mailService: MailService;
let statusSpy: jest.SpyInstance;
let newOrderSpy: jest.SpyInstance;
let sellerA: { token: string; id: string; email: string };
let sellerB: { token: string; id: string; email: string };
let customer: { token: string; id: string; email: string };
let categoryId: string;
let productA: { id: string; price: number };
let productA2: { id: string; price: number };
let productB: { id: string; price: number };
let seq = 0;

async function register(role: Role): Promise<{ token: string; id: string; email: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@seller-orders.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string, email };
}

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

function orderPayload() {
  return {
    shippingName: 'Siti Rahma',
    shippingPhone: '+62 812-3456-7890',
    shippingAddress: 'Jl. Merdeka No. 1',
    shippingCity: 'Surabaya',
    shippingPostalCode: '60111',
  };
}

async function seedProduct(
  sellerId: string,
  overrides: Partial<Prisma.ProductUncheckedCreateInput> = {},
): Promise<{ id: string; price: number }> {
  seq += 1;
  return prisma.product.create({
    data: {
      sellerId,
      categoryId,
      name: `Produk ${seq}`,
      slug: `produk-${seq}-${randomUUID().slice(0, 6)}`,
      description: `Deskripsi ${seq}`,
      price: 5000,
      stock: 10,
      sku: `SKU-${seq}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...overrides,
    },
    select: { id: true, price: true },
  });
}

interface SeedItem {
  productId: string;
  sellerId: string;
  qty: number;
  unitPrice: number;
}

async function seedOrder(options: {
  customerId: string;
  items: SeedItem[];
  status?: OrderStatus;
  createdAt?: Date;
}): Promise<{ id: string; orderNumber: string; total: number }> {
  const total = options.items.reduce((sum, item) => sum + item.unitPrice * item.qty, 0);
  return prisma.order.create({
    data: {
      orderNumber: `ORD-20261209-${randomUUID().slice(0, 6).toUpperCase()}`,
      customerId: options.customerId,
      status: options.status ?? OrderStatus.PENDING,
      subtotal: total,
      total,
      ...orderPayload(),
      createdAt: options.createdAt,
      items: {
        create: options.items.map((item, index) => ({
          productId: item.productId,
          sellerId: item.sellerId,
          productNameSnapshot: `Snapshot ${index + 1}`,
          unitPriceSnapshot: item.unitPrice,
          qty: item.qty,
          lineTotal: item.unitPrice * item.qty,
        })),
      },
    },
    select: { id: true, orderNumber: true, total: true },
  });
}

async function addToCart(token: string, productId: string, qty: number): Promise<void> {
  await server().post('/api/cart/items').set(bearer(token)).send({ productId, qty }).expect(201);
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  prisma = app.get(PrismaService);
  mailService = app.get(MailService);

  sellerA = await register(Role.SELLER);
  sellerB = await register(Role.SELLER);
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
  productA = await seedProduct(sellerA.id, { price: 5000, stock: 10 });
  productA2 = await seedProduct(sellerA.id, { price: 4000, stock: 10 });
  productB = await seedProduct(sellerB.id, { price: 7000, stock: 20 });

  statusSpy = jest.spyOn(mailService, 'sendOrderStatusUpdate').mockResolvedValue(undefined);
  newOrderSpy = jest.spyOn(mailService, 'sendNewOrderToSeller').mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
});

describe('GET /api/seller/orders', () => {
  it('hanya mengembalikan order yang memuat produk seller dengan total dari item seller', async () => {
    const older = await seedOrder({
      customerId: customer.id,
      items: [
        { productId: productA.id, sellerId: sellerA.id, qty: 2, unitPrice: 5000 },
        { productId: productB.id, sellerId: sellerB.id, qty: 1, unitPrice: 7000 },
      ],
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
    });
    const newer = await seedOrder({
      customerId: customer.id,
      items: [{ productId: productA2.id, sellerId: sellerA.id, qty: 1, unitPrice: 4000 }],
      createdAt: new Date('2026-12-02T10:00:00.000Z'),
    });
    await seedOrder({
      customerId: customer.id,
      items: [{ productId: productB.id, sellerId: sellerB.id, qty: 3, unitPrice: 7000 }],
      createdAt: new Date('2026-12-03T10:00:00.000Z'),
    });

    const page1 = await server()
      .get('/api/seller/orders?page=1&limit=1')
      .set(bearer(sellerA.token))
      .expect(200);
    expect(page1.body.meta).toEqual({ total: 2, page: 1, limit: 1, totalPages: 2 });
    expect(page1.body.data).toHaveLength(1);
    expect(page1.body.data[0]).toEqual({
      id: newer.id,
      orderNumber: newer.orderNumber,
      status: 'PENDING',
      totalItems: 1,
      totalAmount: 4000,
      createdAt: '2026-12-02T10:00:00.000Z',
      updatedAt: expect.any(String),
    });

    const page2 = await server()
      .get('/api/seller/orders?page=2&limit=1')
      .set(bearer(sellerA.token))
      .expect(200);
    expect(page2.body.data[0]).toEqual(
      expect.objectContaining({ id: older.id, totalItems: 2, totalAmount: 10000 }),
    );
  });

  it('memfilter status dan menolak query tidak valid dengan 400', async () => {
    const processing = await seedOrder({
      customerId: customer.id,
      status: OrderStatus.PROCESSING,
      items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
    });
    await seedOrder({
      customerId: customer.id,
      items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
    });

    const res = await server()
      .get('/api/seller/orders?status=PROCESSING')
      .set(bearer(sellerA.token))
      .expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].id).toBe(processing.id);

    for (const url of [
      '/api/seller/orders?status=DONE',
      '/api/seller/orders?limit=51',
      '/api/seller/orders?page=0',
      '/api/seller/orders?foo=bar',
    ]) {
      await server().get(url).set(bearer(sellerA.token)).expect(400);
    }
  });

  it('menolak tanpa token (401) dan role CUSTOMER (403)', async () => {
    await server().get('/api/seller/orders').expect(401);
    await server().get('/api/seller/orders').set(bearer(customer.token)).expect(403);
  });
});

describe('GET /api/seller/orders/:id', () => {
  it('mengembalikan detail dengan item seller saja dan tanpa data sensitif customer', async () => {
    const order = await seedOrder({
      customerId: customer.id,
      items: [
        { productId: productA.id, sellerId: sellerA.id, qty: 2, unitPrice: 5000 },
        { productId: productB.id, sellerId: sellerB.id, qty: 1, unitPrice: 7000 },
      ],
    });

    const res = await server()
      .get(`/api/seller/orders/${order.id}`)
      .set(bearer(sellerA.token))
      .expect(200);

    expect(res.body).toEqual(
      expect.objectContaining({
        id: order.id,
        orderNumber: order.orderNumber,
        status: 'PENDING',
        shippingName: 'Siti Rahma',
        shippingPhone: '+62 812-3456-7890',
        shippingAddress: 'Jl. Merdeka No. 1',
        shippingCity: 'Surabaya',
        shippingPostalCode: '60111',
        totalItems: 2,
        totalAmount: 10000,
      }),
    );
    expect(res.body.items).toHaveLength(1);
    expect(res.body.items[0]).toEqual(
      expect.objectContaining({ productId: productA.id, qty: 2, lineTotal: 10000 }),
    );
    expect(res.body.customer).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain(customer.email);
  });

  it('menolak order tanpa produk seller (403), id tidak ada (404), dan role salah (403)', async () => {
    const order = await seedOrder({
      customerId: customer.id,
      items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
    });

    await server()
      .get(`/api/seller/orders/${order.id}`)
      .set(bearer(sellerB.token))
      .expect(403);
    await server()
      .get(`/api/seller/orders/${randomUUID()}`)
      .set(bearer(sellerA.token))
      .expect(404);
    await server()
      .get(`/api/seller/orders/${order.id}`)
      .set(bearer(customer.token))
      .expect(403);
    await server().get(`/api/seller/orders/${order.id}`).expect(401);
  });
});

describe('PATCH /api/seller/orders/:id/status', () => {
  it('memproses PENDING → PROCESSING → SHIPPED → DELIVERED dan mengirim email tiap perubahan', async () => {
    const order = await seedOrder({
      customerId: customer.id,
      items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
    });

    for (const status of ['PROCESSING', 'SHIPPED', 'DELIVERED']) {
      const res = await server()
        .patch(`/api/seller/orders/${order.id}/status`)
        .set(bearer(sellerA.token))
        .send({ status })
        .expect(200);
      expect(res.body.status).toBe(status);
    }

    expect(statusSpy).toHaveBeenCalledTimes(3);
    expect(statusSpy).toHaveBeenLastCalledWith(
      customer.email,
      expect.objectContaining({ orderNumber: order.orderNumber, status: 'DELIVERED' }),
    );

    await server()
      .patch(`/api/seller/orders/${order.id}/status`)
      .set(bearer(sellerA.token))
      .send({ status: 'PROCESSING' })
      .expect(409);
  });

  it.each([
    [OrderStatus.PENDING, OrderStatus.PROCESSING],
    [OrderStatus.PENDING, OrderStatus.CANCELLED],
    [OrderStatus.PROCESSING, OrderStatus.SHIPPED],
    [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
    [OrderStatus.SHIPPED, OrderStatus.DELIVERED],
  ])('mengizinkan transisi %s → %s', async (from, to) => {
    const order = await seedOrder({
      customerId: customer.id,
      status: from,
      items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
    });

    const res = await server()
      .patch(`/api/seller/orders/${order.id}/status`)
      .set(bearer(sellerA.token))
      .send({ status: to })
      .expect(200);
    expect(res.body.status).toBe(to);
  });

  it.each([
    [OrderStatus.PENDING, OrderStatus.SHIPPED],
    [OrderStatus.PENDING, OrderStatus.DELIVERED],
    [OrderStatus.PROCESSING, OrderStatus.PENDING],
    [OrderStatus.SHIPPED, OrderStatus.PENDING],
    [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
    [OrderStatus.DELIVERED, OrderStatus.PROCESSING],
    [OrderStatus.CANCELLED, OrderStatus.PENDING],
  ])('menolak transisi invalid %s → %s dengan 409', async (from, to) => {
    const order = await seedOrder({
      customerId: customer.id,
      status: from,
      items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
    });

    await server()
      .patch(`/api/seller/orders/${order.id}/status`)
      .set(bearer(sellerA.token))
      .send({ status: to })
      .expect(409);

    const stored = await prisma.order.findUniqueOrThrow({ where: { id: order.id } });
    expect(stored.status).toBe(from);
    expect(statusSpy).not.toHaveBeenCalled();
  });

  it.each([OrderStatus.PENDING, OrderStatus.PROCESSING])(
    'cancel dari %s mengembalikan stok seluruh item order',
    async (from) => {
      await prisma.product.update({ where: { id: productA.id }, data: { stock: 7, soldCount: 3 } });
      await prisma.product.update({ where: { id: productB.id }, data: { stock: 19 } });
      const order = await seedOrder({
        customerId: customer.id,
        status: from,
        items: [
          { productId: productA.id, sellerId: sellerA.id, qty: 3, unitPrice: 5000 },
          { productId: productB.id, sellerId: sellerB.id, qty: 1, unitPrice: 7000 },
        ],
      });

      const res = await server()
        .patch(`/api/seller/orders/${order.id}/status`)
        .set(bearer(sellerA.token))
        .send({ status: 'CANCELLED' })
        .expect(200);
      expect(res.body.status).toBe('CANCELLED');
      expect(res.body.totalItems).toBe(3);

      const [restoredA, restoredB] = await Promise.all([
        prisma.product.findUniqueOrThrow({ where: { id: productA.id } }),
        prisma.product.findUniqueOrThrow({ where: { id: productB.id } }),
      ]);
      expect(restoredA).toEqual(expect.objectContaining({ stock: 10, soldCount: 0 }));
      expect(restoredB.stock).toBe(20);
      expect(restoredB.soldCount).toBe(0);
      expect(statusSpy).toHaveBeenCalledWith(
        customer.email,
        expect.objectContaining({ status: 'CANCELLED' }),
      );
    },
  );

  it('menolak cancel dari SHIPPED/DELIVERED dengan 409 tanpa mengubah stok', async () => {
    for (const from of [OrderStatus.SHIPPED, OrderStatus.DELIVERED]) {
      const order = await seedOrder({
        customerId: customer.id,
        status: from,
        items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
      });
      await server()
        .patch(`/api/seller/orders/${order.id}/status`)
        .set(bearer(sellerA.token))
        .send({ status: 'CANCELLED' })
        .expect(409);
    }
    expect((await prisma.product.findUniqueOrThrow({ where: { id: productA.id } })).stock).toBe(10);
  });

  it('menolak body tidak valid dengan 400', async () => {
    const order = await seedOrder({
      customerId: customer.id,
      items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
    });

    for (const body of [{ status: 'DONE' }, { status: 'processing' }, {}]) {
      await server()
        .patch(`/api/seller/orders/${order.id}/status`)
        .set(bearer(sellerA.token))
        .send(body)
        .expect(400);
    }
    await server()
      .patch(`/api/seller/orders/${order.id}/status`)
      .set(bearer(sellerA.token))
      .send({ status: 'PROCESSING', note: 'x' })
      .expect(400);
  });

  it('menolak order tanpa produk seller (403), id tidak ada (404), dan tanpa token (401)', async () => {
    const order = await seedOrder({
      customerId: customer.id,
      items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
    });

    await server()
      .patch(`/api/seller/orders/${order.id}/status`)
      .set(bearer(sellerB.token))
      .send({ status: 'PROCESSING' })
      .expect(403);
    await server()
      .patch(`/api/seller/orders/${randomUUID()}/status`)
      .set(bearer(sellerA.token))
      .send({ status: 'PROCESSING' })
      .expect(404);
    await server()
      .patch(`/api/seller/orders/${order.id}/status`)
      .send({ status: 'PROCESSING' })
      .expect(401);
  });

  it('kegagalan email tidak menggagalkan perubahan status', async () => {
    statusSpy.mockRejectedValueOnce(new Error('SMTP down'));
    const order = await seedOrder({
      customerId: customer.id,
      items: [{ productId: productA.id, sellerId: sellerA.id, qty: 1, unitPrice: 5000 }],
    });

    const res = await server()
      .patch(`/api/seller/orders/${order.id}/status`)
      .set(bearer(sellerA.token))
      .send({ status: 'PROCESSING' })
      .expect(200);
    expect(res.body.status).toBe('PROCESSING');
  });
});

describe('POST /api/orders — notifikasi order baru', () => {
  it('checkout mengirim email order baru ke tiap seller berbeda', async () => {
    await addToCart(customer.token, productA.id, 1);
    await addToCart(customer.token, productB.id, 2);

    const res = await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload())
      .expect(201);

    expect(newOrderSpy).toHaveBeenCalledTimes(2);
    expect(newOrderSpy).toHaveBeenCalledWith(
      sellerA.email,
      expect.objectContaining({
        orderNumber: res.body.orderNumber,
        customerName: 'Siti Rahma',
        items: [expect.objectContaining({ productName: expect.any(String), qty: 1, lineTotal: 5000 })],
      }),
    );
    expect(newOrderSpy).toHaveBeenCalledWith(
      sellerB.email,
      expect.objectContaining({
        orderNumber: res.body.orderNumber,
        items: [expect.objectContaining({ qty: 2, lineTotal: 14000 })],
      }),
    );
  });
});
