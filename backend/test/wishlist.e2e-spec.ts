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
let product: { id: string };
let seq = 0;

async function register(role: Role): Promise<{ token: string; id: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@wishlist.test`;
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
): Promise<{ id: string }> {
  seq += 1;
  return prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId,
      name: `Produk Favorit ${seq}`,
      slug: `produk-favorit-${seq}-${randomUUID().slice(0, 6)}`,
      description: `Deskripsi ${seq}`,
      price: 25000,
      stock: 10,
      sku: `WSH-${seq}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...overrides,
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
  customer = await register(Role.CUSTOMER);
  otherCustomer = await register(Role.CUSTOMER);
});

beforeEach(async () => {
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

describe('Wishlist API', () => {
  it('menolak permintaan tanpa token (401)', async () => {
    await server().get('/api/wishlist').expect(401);
    await server().post(`/api/wishlist/${product.id}`).expect(401);
    await server().delete(`/api/wishlist/${product.id}`).expect(401);
  });

  it('awalnya kosong lalu menambah produk dan idempoten', async () => {
    const empty = await server().get('/api/wishlist').set(bearer(customer.token)).expect(200);
    expect(empty.body).toEqual({ data: [] });

    const added = await server()
      .post(`/api/wishlist/${product.id}`)
      .set(bearer(customer.token))
      .expect(201);
    expect(added.body.data).toHaveLength(1);
    expect(added.body.data[0]).toMatchObject({ id: product.id, name: expect.any(String), price: 25000 });

    const again = await server()
      .post(`/api/wishlist/${product.id}`)
      .set(bearer(customer.token))
      .expect(201);
    expect(again.body.data).toHaveLength(1);
  });

  it('mengisolasi favorit antar pengguna', async () => {
    await server().post(`/api/wishlist/${product.id}`).set(bearer(customer.token)).expect(201);

    const other = await server().get('/api/wishlist').set(bearer(otherCustomer.token)).expect(200);
    expect(other.body.data).toHaveLength(0);

    await server().delete(`/api/wishlist/${product.id}`).set(bearer(otherCustomer.token)).expect(200);

    const mine = await server().get('/api/wishlist').set(bearer(customer.token)).expect(200);
    expect(mine.body.data).toHaveLength(1);
  });

  it('menghapus produk dari favorit', async () => {
    await server().post(`/api/wishlist/${product.id}`).set(bearer(customer.token)).expect(201);

    const removed = await server()
      .delete(`/api/wishlist/${product.id}`)
      .set(bearer(customer.token))
      .expect(200);
    expect(removed.body).toEqual({ data: [] });
  });

  it('menolak produk tidak ada (404) dan produk nonaktif (400)', async () => {
    await server()
      .post(`/api/wishlist/${randomUUID()}`)
      .set(bearer(customer.token))
      .expect(404);

    const inactive = await seedProduct({ isActive: false });
    await server()
      .post(`/api/wishlist/${inactive.id}`)
      .set(bearer(customer.token))
      .expect(400);
  });

  it('menyembunyikan produk yang dinonaktifkan dari daftar favorit', async () => {
    await server().post(`/api/wishlist/${product.id}`).set(bearer(customer.token)).expect(201);

    await prisma.product.update({ where: { id: product.id }, data: { isActive: false } });

    const list = await server().get('/api/wishlist').set(bearer(customer.token)).expect(200);
    expect(list.body).toEqual({ data: [] });
  });
});
