import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { Prisma, Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';

const PASSWORD = 'Password123';
const server = () => request(app.getHttpServer());

let app: INestApplication;
let prisma: PrismaService;
let seller: { token: string; id: string };
let customer: { token: string; id: string };
let otherCustomer: { token: string; id: string };
let categoryId: string;
let product: { id: string; stock: number; price: number };
let seq = 0;

async function register(role: Role): Promise<{ token: string; id: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@cart.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

async function seedProduct(
  overrides: Partial<Prisma.ProductUncheckedCreateInput> = {},
): Promise<{ id: string; stock: number; price: number }> {
  seq += 1;
  return prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId,
      name: `Produk Cart ${seq}`,
      slug: `produk-cart-${seq}-${randomUUID().slice(0, 6)}`,
      description: `Deskripsi ${seq}`,
      price: 5000,
      stock: 10,
      sku: `CRT-${seq}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...overrides,
    },
    select: { id: true, stock: true, price: true },
  });
}

function addItem(token: string, productId: string, qty: number) {
  return server()
    .post('/api/cart/items')
    .set(bearer(token))
    .send({ productId, qty });
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  prisma = app.get(PrismaService);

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
});

afterAll(async () => {
  await app.close();
});

describe('GET /api/cart', () => {
  it('menolak tanpa token (401) dan role SELLER (403)', async () => {
    await server().get('/api/cart').expect(401);
    await server().get('/api/cart').set(bearer(seller.token)).expect(403);
  });

  it('mengembalikan cart kosong dengan total nol', async () => {
    const res = await server().get('/api/cart').set(bearer(customer.token)).expect(200);
    expect(res.body).toEqual({
      id: expect.any(String),
      customerId: customer.id,
      items: [],
      total: 0,
      totalItems: 0,
      updatedAt: expect.any(String),
    });
  });
});

describe('POST /api/cart/items', () => {
  it('menambah item dan menghitung lineTotal/total di server', async () => {
    const res = await addItem(customer.token, product.id, 2).expect(201);
    expect(res.body.totalItems).toBe(2);
    expect(res.body.total).toBe(10000);
    expect(res.body.items[0]).toEqual({
      id: expect.any(String),
      productId: product.id,
      qty: 2,
      unitPrice: 5000,
      lineTotal: 10000,
      product: {
        id: product.id,
        slug: expect.any(String),
        name: expect.any(String),
        price: 5000,
        stock: 10,
        isActive: true,
        thumbnail: null,
      },
    });
  });

  it('menggabungkan qty item yang sama dan menolak total qty melebihi stok', async () => {
    await addItem(customer.token, product.id, 2).expect(201);
    const merged = await addItem(customer.token, product.id, 3).expect(201);
    expect(merged.body.items).toHaveLength(1);
    expect(merged.body.items[0].qty).toBe(5);
    expect(merged.body.totalItems).toBe(5);
    expect(merged.body.total).toBe(25000);

    await addItem(customer.token, product.id, 6).expect(400);
  });

  it('mengembalikan thumbnail dari gambar pertama produk', async () => {
    await prisma.productImage.create({
      data: { productId: product.id, path: 'kartu.png', alt: '', order: 0 },
    });
    await prisma.productImage.create({
      data: { productId: product.id, path: 'kedua.png', alt: '', order: 1 },
    });

    const res = await addItem(customer.token, product.id, 1).expect(201);
    expect(res.body.items[0].product.thumbnail).toBe('kartu.png');
  });

  it('menolak produk tidak ada (404), non-aktif (400), dan stok kurang (400)', async () => {
    await addItem(customer.token, randomUUID(), 1).expect(404);

    const inactive = await seedProduct({ isActive: false });
    await addItem(customer.token, inactive.id, 1).expect(400);

    const scarce = await seedProduct({ stock: 1 });
    await addItem(customer.token, scarce.id, 2).expect(400);
  });

  it.each([
    ['qty nol', () => ({ productId: product.id, qty: 0 })],
    ['qty negatif', () => ({ productId: product.id, qty: -2 })],
    ['qty pecahan', () => ({ productId: product.id, qty: 1.5 })],
    ['productId bukan UUID', () => ({ productId: 'bukan-uuid', qty: 1 })],
    ['properti asing', () => ({ productId: product.id, qty: 1, price: 1 })],
  ])('menolak payload %s dengan 400', async (_label, buildPayload) => {
    const res = await server()
      .post('/api/cart/items')
      .set(bearer(customer.token))
      .send(buildPayload())
      .expect(400);
    expect(res.body).toEqual(expect.objectContaining({ statusCode: 400, error: 'Bad Request' }));
  });

  it('menolak tanpa token (401) dan SELLER (403)', async () => {
    await server().post('/api/cart/items').send({ productId: product.id, qty: 1 }).expect(401);
    await server()
      .post('/api/cart/items')
      .set(bearer(seller.token))
      .send({ productId: product.id, qty: 1 })
      .expect(403);
  });
});

describe('PATCH /api/cart/items/:itemId', () => {
  it('mengubah qty dan mengembalikan total terbaru', async () => {
    const added = await addItem(customer.token, product.id, 2).expect(201);
    const itemId = added.body.items[0].id as string;

    const res = await server()
      .patch(`/api/cart/items/${itemId}`)
      .set(bearer(customer.token))
      .send({ qty: 4 })
      .expect(200);
    expect(res.body.items[0].qty).toBe(4);
    expect(res.body.total).toBe(20000);
  });

  it('menolak qty melebihi stok (400) dan payload invalid (400)', async () => {
    const added = await addItem(customer.token, product.id, 2).expect(201);
    const itemId = added.body.items[0].id as string;

    await server()
      .patch(`/api/cart/items/${itemId}`)
      .set(bearer(customer.token))
      .send({ qty: 11 })
      .expect(400);
    await server()
      .patch(`/api/cart/items/${itemId}`)
      .set(bearer(customer.token))
      .send({ qty: 0 })
      .expect(400);
  });

  it('menolak item milik customer lain (403) dan item tidak ada (404)', async () => {
    const added = await addItem(customer.token, product.id, 2).expect(201);
    const itemId = added.body.items[0].id as string;

    await server()
      .patch(`/api/cart/items/${itemId}`)
      .set(bearer(otherCustomer.token))
      .send({ qty: 1 })
      .expect(403);
    await server()
      .patch(`/api/cart/items/${randomUUID()}`)
      .set(bearer(customer.token))
      .send({ qty: 1 })
      .expect(404);
  });
});

describe('DELETE /api/cart/items/:itemId', () => {
  it('menghapus item dan mengosongkan total', async () => {
    const added = await addItem(customer.token, product.id, 2).expect(201);
    const itemId = added.body.items[0].id as string;

    const res = await server()
      .delete(`/api/cart/items/${itemId}`)
      .set(bearer(customer.token))
      .expect(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.total).toBe(0);
    expect(res.body.totalItems).toBe(0);
  });

  it('menolak item milik customer lain (403) dan item tidak ada (404)', async () => {
    const added = await addItem(customer.token, product.id, 2).expect(201);
    const itemId = added.body.items[0].id as string;

    await server()
      .delete(`/api/cart/items/${itemId}`)
      .set(bearer(otherCustomer.token))
      .expect(403);
    await server()
      .delete(`/api/cart/items/${randomUUID()}`)
      .set(bearer(customer.token))
      .expect(404);
  });
});
