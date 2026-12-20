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
let confirmationSpy: jest.SpyInstance;
let cancellationSpy: jest.SpyInstance;
let seller: { token: string; id: string };
let customer: { token: string; id: string; email: string };
let otherCustomer: { token: string; id: string; email: string };
let categoryId: string;
let product: { id: string; stock: number; price: number };
let secondProduct: { id: string; stock: number; price: number };
let seq = 0;

async function register(role: Role): Promise<{ token: string; id: string; email: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@orders.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return {
    token: res.body.accessToken as string,
    id: res.body.user.id as string,
    email,
  };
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
  overrides: Partial<Prisma.ProductUncheckedCreateInput> = {},
): Promise<{ id: string; stock: number; price: number }> {
  seq += 1;
  return prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId,
      name: `Produk Order ${seq}`,
      slug: `produk-order-${seq}-${randomUUID().slice(0, 6)}`,
      description: `Deskripsi ${seq}`,
      price: 5000,
      stock: 10,
      sku: `ORD-${seq}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...overrides,
    },
    select: { id: true, stock: true, price: true },
  });
}

async function addToCart(token: string, productId: string, qty: number): Promise<void> {
  await server()
    .post('/api/cart/items')
    .set(bearer(token))
    .send({ productId, qty })
    .expect(201);
}

async function checkout(
  token: string,
  productId: string,
  qty: number,
  payload = orderPayload(),
) {
  await addToCart(token, productId, qty);
  return server().post('/api/orders').set(bearer(token)).send(payload);
}

async function seedOrder(options: {
  customerId: string;
  status?: OrderStatus;
  productId: string;
  qty: number;
  lineTotal: number;
  createdAt?: Date;
}): Promise<{ id: string; orderNumber: string }> {
  const order = await prisma.order.create({
    data: {
      orderNumber: `ORD-20261209-${randomUUID().slice(0, 6).toUpperCase()}`,
      customerId: options.customerId,
      status: options.status ?? OrderStatus.PENDING,
      subtotal: options.lineTotal,
      total: options.lineTotal,
      ...orderPayload(),
      createdAt: options.createdAt,
      items: {
        create: [
          {
            productId: options.productId,
            sellerId: seller.id,
            productNameSnapshot: 'Snapshot',
            unitPriceSnapshot: options.lineTotal,
            qty: options.qty,
            lineTotal: options.lineTotal,
          },
        ],
      },
    },
    select: { id: true, orderNumber: true },
  });
  return order;
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  prisma = app.get(PrismaService);
  mailService = app.get(MailService);

  seller = await register(Role.SELLER);
  customer = await register(Role.CUSTOMER);
  otherCustomer = await register(Role.CUSTOMER);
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
    data: {
      name: `Kategori ${randomUUID().slice(0, 4)}`,
      slug: `kategori-${randomUUID().slice(0, 8)}`,
    },
  });
  categoryId = category.id;
  product = await seedProduct();
  secondProduct = await seedProduct({ price: 7000, stock: 5 });

  confirmationSpy = jest.spyOn(mailService, 'sendOrderConfirmation').mockResolvedValue(undefined);
  cancellationSpy = jest.spyOn(mailService, 'sendOrderCancellation').mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
});

describe('POST /api/orders', () => {
  it('checkout sukses: order PENDING, snapshot, stok turun, cart kosong, email dikirim', async () => {
    await addToCart(customer.token, product.id, 2);
    await addToCart(customer.token, secondProduct.id, 1);

    const res = await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload())
      .expect(201);

    expect(res.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        orderNumber: expect.stringMatching(/^ORD-\d{8}-[0-9A-Z]{6}$/),
        status: 'PENDING',
        subtotal: 17000,
        shippingCost: 30000,
        total: 47000,
        shippingName: 'Siti Rahma',
        shippingCity: 'Surabaya',
        items: expect.any(Array),
      }),
    );
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          productId: secondProduct.id,
          sellerId: seller.id,
          productNameSnapshot: expect.any(String),
          unitPriceSnapshot: 7000,
          qty: 1,
          lineTotal: 7000,
        }),
        expect.objectContaining({
          productId: product.id,
          sellerId: seller.id,
          productNameSnapshot: expect.any(String),
          unitPriceSnapshot: 5000,
          qty: 2,
          lineTotal: 10000,
        }),
      ]),
    );

    const cart = await server().get('/api/cart').set(bearer(customer.token)).expect(200);
    expect(cart.body.items).toEqual([]);

    const updated = await prisma.product.findMany({
      where: { id: { in: [product.id, secondProduct.id] } },
      select: { id: true, stock: true, soldCount: true },
    });
    expect(updated).toEqual(
      expect.arrayContaining([
        { id: product.id, stock: 8, soldCount: 2 },
        { id: secondProduct.id, stock: 4, soldCount: 1 },
      ]),
    );

    expect(confirmationSpy).toHaveBeenCalledTimes(1);
    expect(confirmationSpy).toHaveBeenCalledWith(
      customer.email,
      expect.objectContaining({ orderNumber: res.body.orderNumber, total: 47000 }),
    );
  });

  it('menolak cart kosong dengan 400 tanpa membuat order', async () => {
    const res = await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload())
      .expect(400);
    expect(res.body.message).toBe('Keranjang kosong');
    expect(await prisma.order.count()).toBe(0);
    expect(confirmationSpy).not.toHaveBeenCalled();
  });

  it('menolak stok kurang dengan 400 dan rollback seluruh transaksi', async () => {
    await addToCart(customer.token, product.id, 3);
    await prisma.product.update({ where: { id: product.id }, data: { stock: 2 } });

    const res = await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload())
      .expect(400);
    expect(res.body.message).toContain('tidak cukup');

    expect(await prisma.order.count()).toBe(0);
    const cart = await server().get('/api/cart').set(bearer(customer.token)).expect(200);
    expect(cart.body.items).toHaveLength(1);
    const current = await prisma.product.findUniqueOrThrow({
      where: { id: product.id },
      select: { stock: true, soldCount: true },
    });
    expect(current).toEqual({ stock: 2, soldCount: 0 });
  });

  it('mengirim email tidak menggagalkan checkout saat SMTP gagal', async () => {
    confirmationSpy.mockRejectedValueOnce(new Error('SMTP down'));
    await addToCart(customer.token, product.id, 1);

    const res = await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload())
      .expect(201);
    expect(res.body.status).toBe('PENDING');
    expect(await prisma.order.count()).toBe(1);
  });

  it.each([
    ['shippingName kosong', () => ({ ...orderPayload(), shippingName: '   ' })],
    ['shippingPhone tidak valid', () => ({ ...orderPayload(), shippingPhone: 'abc' })],
    ['shippingAddress kosong', () => ({ ...orderPayload(), shippingAddress: '' })],
    ['shippingCity kosong', () => ({ ...orderPayload(), shippingCity: '' })],
    ['shippingPostalCode kosong', () => ({ ...orderPayload(), shippingPostalCode: '' })],
    ['properti asing', () => ({ ...orderPayload(), discount: 1000 })],
  ])('menolak payload %s dengan 400', async (_label, buildPayload) => {
    await addToCart(customer.token, product.id, 1);
    const res = await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(buildPayload())
      .expect(400);
    expect(res.body.statusCode).toBe(400);
  });

  it('menolak tanpa token (401) dan role SELLER (403)', async () => {
    await server().post('/api/orders').send(orderPayload()).expect(401);
    await server()
      .post('/api/orders')
      .set(bearer(seller.token))
      .send(orderPayload())
      .expect(403);
  });
});

describe('GET /api/orders', () => {
  it('hanya mengembalikan order milik customer dengan pagination dan totalItems', async () => {
    await seedOrder({ customerId: customer.id, productId: product.id, qty: 2, lineTotal: 10000 });
    await seedOrder({ customerId: customer.id, productId: product.id, qty: 1, lineTotal: 5000 });
    await seedOrder({
      customerId: otherCustomer.id,
      productId: product.id,
      qty: 5,
      lineTotal: 25000,
    });

    const page1 = await server()
      .get('/api/orders?page=1&limit=1')
      .set(bearer(customer.token))
      .expect(200);
    expect(page1.body.meta).toEqual({ total: 2, page: 1, limit: 1, totalPages: 2 });
    expect(page1.body.data).toHaveLength(1);
    expect(page1.body.data[0]).toEqual(
      expect.objectContaining({
        orderNumber: expect.stringMatching(/^ORD-/),
        totalItems: expect.any(Number),
      }),
    );

    const page2 = await server()
      .get('/api/orders?page=2&limit=1')
      .set(bearer(customer.token))
      .expect(200);
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.meta.page).toBe(2);
  });

  it('memfilter status dan rentang tanggal', async () => {
    const done = await seedOrder({
      customerId: customer.id,
      status: OrderStatus.PROCESSING,
      productId: product.id,
      qty: 1,
      lineTotal: 5000,
      createdAt: new Date('2026-12-01T10:00:00.000Z'),
    });
    await seedOrder({
      customerId: customer.id,
      productId: product.id,
      qty: 1,
      lineTotal: 5000,
      createdAt: new Date('2026-12-09T10:00:00.000Z'),
    });

    const byStatus = await server()
      .get('/api/orders?status=PROCESSING')
      .set(bearer(customer.token))
      .expect(200);
    expect(byStatus.body.data).toHaveLength(1);
    expect(byStatus.body.data[0].id).toBe(done.id);

    const byDate = await server()
      .get('/api/orders?startDate=2026-12-08T00:00:00.000Z&endDate=2026-12-10T00:00:00.000Z')
      .set(bearer(customer.token))
      .expect(200);
    expect(byDate.body.data).toHaveLength(1);
    expect(byDate.body.data[0].id).not.toBe(done.id);
  });

  it.each([
    ['status tidak dikenal', '/api/orders?status=DONE'],
    ['tanggal tidak ISO', '/api/orders?startDate=kemarin'],
    ['rentang tanggal terbalik', '/api/orders?startDate=2026-12-10&endDate=2026-12-01'],
    ['limit lebih dari 50', '/api/orders?limit=51'],
    ['page nol', '/api/orders?page=0'],
  ])('menolak query %s dengan 400', async (_label, url) => {
    await server().get(url).set(bearer(customer.token)).expect(400);
  });

  it('menolak tanpa token (401) dan role SELLER (403)', async () => {
    await server().get('/api/orders').expect(401);
    await server().get('/api/orders').set(bearer(seller.token)).expect(403);
  });
});

describe('GET /api/orders/:id', () => {
  it('mengembalikan detail order milik sendiri', async () => {
    const seeded = await seedOrder({
      customerId: customer.id,
      productId: product.id,
      qty: 2,
      lineTotal: 10000,
    });

    const res = await server()
      .get(`/api/orders/${seeded.id}`)
      .set(bearer(customer.token))
      .expect(200);
    expect(res.body).toEqual(
      expect.objectContaining({
        id: seeded.id,
        orderNumber: seeded.orderNumber,
        status: 'PENDING',
        items: [
          expect.objectContaining({
            productId: product.id,
            qty: 2,
            lineTotal: 10000,
            productNameSnapshot: 'Snapshot',
          }),
        ],
      }),
    );
  });

  it('menolak order milik customer lain (403) dan id tidak ada (404)', async () => {
    const seeded = await seedOrder({
      customerId: customer.id,
      productId: product.id,
      qty: 1,
      lineTotal: 5000,
    });

    await server()
      .get(`/api/orders/${seeded.id}`)
      .set(bearer(otherCustomer.token))
      .expect(403);
    await server()
      .get(`/api/orders/${randomUUID()}`)
      .set(bearer(customer.token))
      .expect(404);
  });
});

describe('PATCH /api/orders/:id/cancel', () => {
  it('membatalkan order PENDING, mengembalikan stok, dan mengirim email', async () => {
    const created = await checkout(customer.token, product.id, 3);
    expect(created.status).toBe(201);
    expect(created.body.status).toBe('PENDING');
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).stock,
    ).toBe(7);

    const res = await server()
      .patch(`/api/orders/${created.body.id}/cancel`)
      .set(bearer(customer.token))
      .expect(200);
    expect(res.body.status).toBe('CANCELLED');

    const restored = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(restored.stock).toBe(10);
    expect(cancellationSpy).toHaveBeenCalledTimes(1);
    expect(cancellationSpy).toHaveBeenCalledWith(
      customer.email,
      expect.objectContaining({ orderNumber: created.body.orderNumber }),
    );
  });

  it('menolak pembatalan kedua dan order non-PENDING dengan 409', async () => {
    const created = await checkout(customer.token, product.id, 1);
    expect(created.status).toBe(201);
    await server()
      .patch(`/api/orders/${created.body.id}/cancel`)
      .set(bearer(customer.token))
      .expect(200);

    await server()
      .patch(`/api/orders/${created.body.id}/cancel`)
      .set(bearer(customer.token))
      .expect(409);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).stock).toBe(10);

    const processing = await seedOrder({
      customerId: customer.id,
      status: OrderStatus.PROCESSING,
      productId: product.id,
      qty: 1,
      lineTotal: 5000,
    });
    await server()
      .patch(`/api/orders/${processing.id}/cancel`)
      .set(bearer(customer.token))
      .expect(409);
  });

  it('menolak order milik customer lain (403) dan id tidak ada (404)', async () => {
    const created = await checkout(customer.token, product.id, 1);
    expect(created.status).toBe(201);

    await server()
      .patch(`/api/orders/${created.body.id}/cancel`)
      .set(bearer(otherCustomer.token))
      .expect(403);
    await server()
      .patch(`/api/orders/${randomUUID()}/cancel`)
      .set(bearer(customer.token))
      .expect(404);
  });
});
