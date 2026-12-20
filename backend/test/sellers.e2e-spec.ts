import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';

const PASSWORD = 'Password123';
const server = () => request(app.getHttpServer());
let app: INestApplication;
let prisma: PrismaService;
let sellerId: string;
let customerId: string;

async function register(role: Role): Promise<{ email: string; id: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@seller.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Toko ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { email, id: res.body.user.id as string };
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  prisma = app.get(PrismaService);
  sellerId = (await register(Role.SELLER)).id;
  customerId = (await register(Role.CUSTOMER)).id;
});

beforeEach(async () => {
  await prisma.review.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.update({
    where: { id: sellerId },
    data: {
      storeAddress: 'Jl. Raya Darmo No. 10',
      storeDescription: 'Toko serba ada',
      storeCity: 'Surabaya',
      storeProvince: 'Jawa Timur',
    },
  });
});

afterAll(async () => {
  await app.close();
});

describe('GET /api/sellers/:id', () => {
  it('mengembalikan profil publik toko beserta statistik produk, terjual, dan rating', async () => {
    const category = await prisma.category.create({
      data: { name: 'Elektronik', slug: `elektronik-${randomUUID().slice(0, 6)}` },
    });
    const product = await prisma.product.create({
      data: {
        sellerId,
        categoryId: category.id,
        name: 'Produk Toko',
        slug: `produk-toko-${randomUUID().slice(0, 8)}`,
        description: 'Deskripsi',
        price: 10000,
        stock: 5,
        soldCount: 7,
        sku: `SLR-${randomUUID().slice(0, 8).toUpperCase()}`,
      },
    });
    await prisma.review.create({
      data: { productId: product.id, customerId, rating: 4, comment: 'Baik' },
    });

    const res = await server().get(`/api/sellers/${sellerId}`).expect(200);
    expect(res.body).toMatchObject({
      id: sellerId,
      storeDescription: 'Toko serba ada',
      storeCity: 'Surabaya',
      storeProvince: 'Jawa Timur',
      productCount: 1,
      soldCount: 7,
      rating: { average: 4, count: 1 },
    });
    expect(res.body.joinedAt).toEqual(expect.any(String));
  });

  it('404 untuk id tidak ada / bukan seller', async () => {
    await server().get(`/api/sellers/${randomUUID()}`).expect(404);
    await server().get(`/api/sellers/${customerId}`).expect(404);
  });

  it('produk publik bisa difilter dengan sellerId', async () => {
    const other = await register(Role.SELLER);
    const category = await prisma.category.create({
      data: { name: 'Fashion', slug: `fashion-${randomUUID().slice(0, 6)}` },
    });
    const base = {
      categoryId: category.id,
      description: 'Deskripsi',
      price: 10000,
      stock: 5,
    };
    await prisma.product.create({
      data: {
        ...base,
        sellerId,
        name: 'Produk Seller A',
        slug: `produk-a-${randomUUID().slice(0, 8)}`,
        sku: `SLR-A-${randomUUID().slice(0, 6).toUpperCase()}`,
      },
    });
    await prisma.product.create({
      data: {
        ...base,
        sellerId: other.id,
        name: 'Produk Seller B',
        slug: `produk-b-${randomUUID().slice(0, 8)}`,
        sku: `SLR-B-${randomUUID().slice(0, 6).toUpperCase()}`,
      },
    });

    const res = await server().get(`/api/products?sellerId=${sellerId}`).expect(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].name).toBe('Produk Seller A');
  });
});
