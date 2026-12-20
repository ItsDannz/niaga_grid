import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { Prisma, Role } from '../src/generated/prisma/client';
import { MailService } from '../src/mail/mail.service';
import { PrismaService } from '../src/prisma/prisma.service';

const PASSWORD = 'Password123';
const server = () => request(app.getHttpServer());

let app: INestApplication;
let prisma: PrismaService;
let lowStockSpy: jest.SpyInstance;
let seller: { token: string; id: string; email: string };
let otherSeller: { token: string; id: string };
let customer: { token: string; id: string };
let categoryId: string;
let normal: { id: string };
let low: { id: string };
let out: { id: string };
let seq = 0;

async function register(role: Role): Promise<{ token: string; id: string; email: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@inventory.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string, email };
}

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

async function seedProduct(
  sellerId: string,
  overrides: Partial<Prisma.ProductUncheckedCreateInput> = {},
): Promise<{ id: string; name: string; sku: string }> {
  seq += 1;
  return prisma.product.create({
    data: {
      sellerId,
      categoryId,
      name: `Produk ${seq}`,
      slug: `produk-${seq}-${randomUUID().slice(0, 6)}`,
      description: `Deskripsi ${seq}`,
      price: 5000,
      stock: 15,
      sku: `SKU-${seq}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...overrides,
    },
    select: { id: true, name: true, sku: true },
  });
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
  normal = await seedProduct(seller.id, { name: 'Stok Normal', stock: 15 });
  low = await seedProduct(seller.id, { name: 'Stok Menipis', stock: 5 });
  out = await seedProduct(seller.id, { name: 'Stok Habis', stock: 0 });
  await seedProduct(otherSeller.id, { name: 'Produk Seller Lain', stock: 8 });

  lowStockSpy = jest
    .spyOn(app.get(MailService), 'sendLowStockAlert')
    .mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

afterAll(async () => {
  await app.close();
});

describe('GET /api/seller/inventory', () => {
  it('mengembalikan produk seller dengan flag lowStock/outOfStock dari server', async () => {
    const res = await server()
      .get('/api/seller/inventory')
      .set(bearer(seller.token))
      .expect(200);

    expect(res.body.meta).toEqual({ total: 3, page: 1, limit: 10, totalPages: 1 });
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: normal.id, stock: 15, lowStock: false, outOfStock: false }),
        expect.objectContaining({ id: low.id, stock: 5, lowStock: true, outOfStock: false }),
        expect.objectContaining({ id: out.id, stock: 0, lowStock: false, outOfStock: true }),
      ]),
    );
    expect(res.body.data[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: expect.any(String),
        sku: expect.any(String),
        isActive: true,
        soldCount: 0,
        thumbnail: null,
        updatedAt: expect.any(String),
      }),
    );
  });

  it('memfilter low/out dan mendukung pagination', async () => {
    const lowRes = await server()
      .get('/api/seller/inventory?filter=low')
      .set(bearer(seller.token))
      .expect(200);
    expect(lowRes.body.data.map((item: { id: string }) => item.id)).toEqual([low.id]);

    const outRes = await server()
      .get('/api/seller/inventory?filter=out')
      .set(bearer(seller.token))
      .expect(200);
    expect(outRes.body.data.map((item: { id: string }) => item.id)).toEqual([out.id]);

    const page2 = await server()
      .get('/api/seller/inventory?page=2&limit=2')
      .set(bearer(seller.token))
      .expect(200);
    expect(page2.body.meta).toEqual({ total: 3, page: 2, limit: 2, totalPages: 2 });
    expect(page2.body.data).toHaveLength(1);
  });

  it('menampilkan thumbnail dari gambar pertama', async () => {
    await prisma.productImage.create({
      data: { productId: normal.id, path: '/api/uploads/foto.jpg', alt: 'foto', order: 0 },
    });

    const res = await server()
      .get('/api/seller/inventory')
      .set(bearer(seller.token))
      .expect(200);
    const item = res.body.data.find((row: { id: string }) => row.id === normal.id);
    expect(item.thumbnail).toBe('/api/uploads/foto.jpg');
  });

  it.each([
    ['filter tidak dikenal', '/api/seller/inventory?filter=foo'],
    ['limit lebih dari 50', '/api/seller/inventory?limit=51'],
    ['page nol', '/api/seller/inventory?page=0'],
    ['properti asing', '/api/seller/inventory?sort=name'],
  ])('menolak query %s dengan 400', async (_label, url) => {
    await server().get(url).set(bearer(seller.token)).expect(400);
  });

  it('menolak tanpa token (401) dan role CUSTOMER (403)', async () => {
    await server().get('/api/seller/inventory').expect(401);
    await server().get('/api/seller/inventory').set(bearer(customer.token)).expect(403);
  });
});

describe('PATCH /api/seller/inventory/:id/stock', () => {
  it('memperbarui stok dan menandai out-of-stock saat stok 0', async () => {
    const updated = await server()
      .patch(`/api/seller/inventory/${normal.id}/stock`)
      .set(bearer(seller.token))
      .send({ stock: 7 })
      .expect(200);
    expect(updated.body).toEqual(
      expect.objectContaining({ id: normal.id, stock: 7, lowStock: true, outOfStock: false }),
    );

    const emptied = await server()
      .patch(`/api/seller/inventory/${normal.id}/stock`)
      .set(bearer(seller.token))
      .send({ stock: 0 })
      .expect(200);
    expect(emptied.body).toEqual(
      expect.objectContaining({ stock: 0, lowStock: false, outOfStock: true }),
    );
    expect((await prisma.product.findUniqueOrThrow({ where: { id: normal.id } })).stock).toBe(0);
  });

  it.each([[{ stock: -1 }], [{ stock: 2.5 }], [{ stock: 'banyak' }], [{}], [{ stock: 1, x: 2 }]])(
    'menolak body tidak valid %j dengan 400',
    async (body) => {
      await server()
        .patch(`/api/seller/inventory/${normal.id}/stock`)
        .set(bearer(seller.token))
        .send(body)
        .expect(400);
      expect((await prisma.product.findUniqueOrThrow({ where: { id: normal.id } })).stock).toBe(15);
    },
  );

  it('menolak produk seller lain (403), id tidak ada (404), dan tanpa token (401)', async () => {
    await server()
      .patch(`/api/seller/inventory/${normal.id}/stock`)
      .set(bearer(otherSeller.token))
      .send({ stock: 3 })
      .expect(403);
    await server()
      .patch(`/api/seller/inventory/${randomUUID()}/stock`)
      .set(bearer(seller.token))
      .send({ stock: 3 })
      .expect(404);
    await server()
      .patch(`/api/seller/inventory/${normal.id}/stock`)
      .send({ stock: 3 })
      .expect(401);
  });

  it('mengirim email low-stock sekali dan reset flag saat stok pulih', async () => {
    const product = await seedProduct(seller.id, { stock: 12 });

    await server()
      .patch(`/api/seller/inventory/${product.id}/stock`)
      .set(bearer(seller.token))
      .send({ stock: 9 })
      .expect(200);
    expect(lowStockSpy).toHaveBeenCalledTimes(1);
    expect(lowStockSpy).toHaveBeenCalledWith(seller.email, {
      name: product.name,
      sku: product.sku,
      stock: 9,
    });
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).lowStockAlertSent,
    ).toBe(true);

    await server()
      .patch(`/api/seller/inventory/${product.id}/stock`)
      .set(bearer(seller.token))
      .send({ stock: 5 })
      .expect(200);
    expect(lowStockSpy).toHaveBeenCalledTimes(1);

    await server()
      .patch(`/api/seller/inventory/${product.id}/stock`)
      .set(bearer(seller.token))
      .send({ stock: 10 })
      .expect(200);
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).lowStockAlertSent,
    ).toBe(false);

    await server()
      .patch(`/api/seller/inventory/${product.id}/stock`)
      .set(bearer(seller.token))
      .send({ stock: 4 })
      .expect(200);
    expect(lowStockSpy).toHaveBeenCalledTimes(2);
  });

  it('kegagalan email low-stock tidak menggagalkan update stok', async () => {
    const product = await seedProduct(seller.id, { stock: 12 });
    lowStockSpy.mockRejectedValueOnce(new Error('SMTP down'));

    const res = await server()
      .patch(`/api/seller/inventory/${product.id}/stock`)
      .set(bearer(seller.token))
      .send({ stock: 3 })
      .expect(200);
    expect(res.body.stock).toBe(3);
    expect(
      (await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).lowStockAlertSent,
    ).toBe(true);
  });
});

describe('checkout menembus ambang low stock', () => {
  it('mengirim email low-stock sekali saat stok turun di bawah 10 lewat checkout', async () => {
    const product = await seedProduct(seller.id, { stock: 12 });

    await server()
      .post('/api/cart/items')
      .set(bearer(customer.token))
      .send({ productId: product.id, qty: 3 })
      .expect(201);
    await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload())
      .expect(201);

    expect(lowStockSpy).toHaveBeenCalledTimes(1);
    expect(lowStockSpy).toHaveBeenCalledWith(seller.email, {
      name: product.name,
      sku: product.sku,
      stock: 9,
    });

    await server()
      .post('/api/cart/items')
      .set(bearer(customer.token))
      .send({ productId: product.id, qty: 1 })
      .expect(201);
    await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload())
      .expect(201);

    expect(lowStockSpy).toHaveBeenCalledTimes(1);
    expect((await prisma.product.findUniqueOrThrow({ where: { id: product.id } })).stock).toBe(8);
  });
});
