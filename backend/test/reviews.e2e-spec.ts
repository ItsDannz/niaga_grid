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
let product: { id: string; slug: string };
let seq = 0;

async function register(role: Role): Promise<{ token: string; id: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@review.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

async function seedProduct(): Promise<{ id: string; slug: string }> {
  seq += 1;
  const slug = `produk-ulasan-${seq}-${randomUUID().slice(0, 6)}`;
  return prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId,
      name: `Produk Ulasan ${seq}`,
      slug,
      description: `Deskripsi ${seq}`,
      price: 50000,
      stock: 10,
      sku: `REV-${seq}-${randomUUID().slice(0, 6).toUpperCase()}`,
    },
    select: { id: true, slug: true },
  });
}

async function createDeliveredOrder(customerId: string): Promise<void> {
  await prisma.order.create({
    data: {
      orderNumber: `ORD-REV-${randomUUID().slice(0, 8)}`,
      customerId,
      status: 'DELIVERED',
      subtotal: 50000,
      total: 50000,
      shippingName: 'Pembeli Uji',
      shippingPhone: '081234567890',
      shippingAddress: 'Jl. Merdeka No. 1',
      shippingCity: 'Surabaya',
      shippingPostalCode: '60111',
      items: {
        create: {
          productId: product.id,
          sellerId: seller.id,
          productNameSnapshot: 'Produk Uji',
          unitPriceSnapshot: 50000,
          qty: 1,
          lineTotal: 50000,
        },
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
  otherCustomer = await register(Role.CUSTOMER);
});

beforeEach(async () => {
  await prisma.review.deleteMany();
  await prisma.wishlistItem.deleteMany();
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

describe('Ulasan produk', () => {
  it('daftar ulasan publik kosong dan 404 untuk slug tidak dikenal', async () => {
    const res = await server().get(`/api/products/${product.slug}/reviews`).expect(200);
    expect(res.body).toEqual({ data: [], summary: { average: 0, count: 0 } });

    await server().get('/api/products/tidak-ada/reviews').expect(404);
  });

  it('menolak tanpa token (401), role SELLER (403), dan customer yang belum membeli (403)', async () => {
    await server().post(`/api/products/${product.slug}/reviews`).send({ rating: 5, comment: 'Bagus' }).expect(401);
    await server()
      .post(`/api/products/${product.slug}/reviews`)
      .set(bearer(seller.token))
      .send({ rating: 5, comment: 'Bagus' })
      .expect(403);
    await server()
      .post(`/api/products/${product.slug}/reviews`)
      .set(bearer(customer.token))
      .send({ rating: 5, comment: 'Bagus' })
      .expect(403);
  });

  it('customer dengan pesanan DELIVERED dapat menulis ulasan sekali dan status eligibility berubah', async () => {
    await createDeliveredOrder(customer.id);

    const before = await server()
      .get(`/api/products/${product.slug}/reviews/eligibility`)
      .set(bearer(customer.token))
      .expect(200);
    expect(before.body).toEqual({ hasPurchased: true, alreadyReviewed: false, canReview: true });

    const created = await server()
      .post(`/api/products/${product.slug}/reviews`)
      .set(bearer(customer.token))
      .send({ rating: 4, comment: '  Produk sesuai deskripsi.  ' })
      .expect(201);
    expect(created.body).toMatchObject({
      productId: product.id,
      customerName: 'Pengguna CUSTOMER',
      rating: 4,
      comment: 'Produk sesuai deskripsi.',
    });

    await server()
      .post(`/api/products/${product.slug}/reviews`)
      .set(bearer(customer.token))
      .send({ rating: 5, comment: 'Ulasan kedua' })
      .expect(409);

    const after = await server()
      .get(`/api/products/${product.slug}/reviews/eligibility`)
      .set(bearer(customer.token))
      .expect(200);
    expect(after.body).toEqual({ hasPurchased: true, alreadyReviewed: true, canReview: false });
  });

  it('customer lain yang belum membeli tidak eligible dan daftar ulasan menghitung rata-rata', async () => {
    const other = await server()
      .get(`/api/products/${product.slug}/reviews/eligibility`)
      .set(bearer(otherCustomer.token))
      .expect(200);
    expect(other.body).toEqual({ hasPurchased: false, alreadyReviewed: false, canReview: false });

    await createDeliveredOrder(customer.id);
    await createDeliveredOrder(otherCustomer.id);
    await server()
      .post(`/api/products/${product.slug}/reviews`)
      .set(bearer(customer.token))
      .send({ rating: 5, comment: 'Sangat baik' })
      .expect(201);
    await server()
      .post(`/api/products/${product.slug}/reviews`)
      .set(bearer(otherCustomer.token))
      .send({ rating: 4, comment: 'Bagus juga' })
      .expect(201);

    const list = await server().get(`/api/products/${product.slug}/reviews`).expect(200);
    expect(list.body.summary).toEqual({ average: 4.5, count: 2 });
    expect(list.body.data).toHaveLength(2);
  });

  it('memvalidasi rating 1–5 dan komentar wajib', async () => {
    await createDeliveredOrder(customer.id);
    await server()
      .post(`/api/products/${product.slug}/reviews`)
      .set(bearer(customer.token))
      .send({ rating: 6, comment: 'Terlalu tinggi' })
      .expect(400);
    await server()
      .post(`/api/products/${product.slug}/reviews`)
      .set(bearer(customer.token))
      .send({ rating: 5, comment: '   ' })
      .expect(400);
  });
});

export type _Unused = Prisma.ReviewCreateInput;
