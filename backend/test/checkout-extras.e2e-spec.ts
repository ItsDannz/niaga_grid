import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';
import { estimateShippingDays } from '../src/orders/shipping-estimate';

const PASSWORD = 'Password123';
const server = () => request(app.getHttpServer());

let app: INestApplication;
let prisma: PrismaService;
let seller: { token: string; id: string };
let customer: { token: string; id: string };
let otherCustomer: { token: string; id: string };
let categoryId: string;
let productId: string;

async function register(role: Role): Promise<{ token: string; id: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@checkout.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

async function checkoutWith(city: string, paymentMethod: string) {
  const cart = await prisma.cart.findUnique({ where: { customerId: customer.id } });
  const cartId =
    cart?.id ??
    (
      await prisma.cart.create({
        data: { customerId: customer.id },
      })
    ).id;
  await prisma.cartItem.upsert({
    where: { cartId_productId: { cartId, productId } },
    create: { cartId, productId, qty: 1 },
    update: { qty: 1 },
  });
  return server()
    .post('/api/orders')
    .set(bearer(customer.token))
    .send({
      shippingName: 'Pembeli Uji',
      shippingPhone: '081234567890',
      shippingAddress: 'Jl. Merdeka No. 1',
      shippingCity: city,
      shippingPostalCode: '60111',
      paymentMethod,
    })
    .expect(201);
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
  await prisma.user.updateMany({
    where: { role: Role.CUSTOMER },
    data: { storeAddress: null, storeCity: null, storeProvince: null },
  });
  await prisma.user.update({
    where: { id: seller.id },
    data: { storeAddress: 'Jl. Raya Darmo No. 10', storeCity: 'Surabaya', storeProvince: 'Jawa Timur' },
  });

  const category = await prisma.category.create({
    data: {
      name: `Kategori ${randomUUID().slice(0, 4)}`,
      slug: `kategori-${randomUUID().slice(0, 8)}`,
    },
  });
  categoryId = category.id;
  const product = await prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId,
      name: 'Produk Checkout',
      slug: `produk-checkout-${randomUUID().slice(0, 8)}`,
      description: 'Deskripsi',
      price: 50000,
      stock: 10,
      sku: `CHK-${randomUUID().slice(0, 8).toUpperCase()}`,
    },
  });
  productId = product.id;
});

afterAll(async () => {
  await app.close();
});

describe('Alamat toko seller', () => {
  it('GET/PATCH profil toko: wajib login (401), customer 403, seller dapat membaca & mengubah', async () => {
    await server().get('/api/seller/profile').expect(401);
    await server().get('/api/seller/profile').set(bearer(customer.token)).expect(403);

    const before = await server().get('/api/seller/profile').set(bearer(seller.token)).expect(200);
    expect(before.body).toMatchObject({ storeCity: 'Surabaya', storeProvince: 'Jawa Timur' });

    const updated = await server()
      .patch('/api/seller/profile')
      .set(bearer(seller.token))
      .send({ storeAddress: 'Jl. Baru 1', storeCity: 'Malang', storeProvince: 'Jawa Timur' })
      .expect(200);
    expect(updated.body).toMatchObject({ storeAddress: 'Jl. Baru 1', storeCity: 'Malang' });

    await server()
      .patch('/api/seller/profile')
      .set(bearer(seller.token))
      .send({ storeCity: 'x'.repeat(101) })
      .expect(400);
  });
});

describe('Estimasi pengiriman & pembayaran', () => {
  it('menghitung estimasi berdasarkan kota/provinsi asal dan tujuan', () => {
    expect(
      estimateShippingDays({ sellerCity: 'Surabaya', sellerProvince: 'Jawa Timur', destinationCity: 'Kota Surabaya' }),
    ).toEqual({ minDays: 1, maxDays: 2 });
    expect(
      estimateShippingDays({ sellerCity: 'Surabaya', sellerProvince: 'Jawa Timur', destinationCity: 'Malang' }),
    ).toEqual({ minDays: 2, maxDays: 4 });
    expect(
      estimateShippingDays({ sellerCity: 'Surabaya', sellerProvince: 'Jawa Timur', destinationCity: 'Jakarta' }),
    ).toEqual({ minDays: 4, maxDays: 7 });
    expect(
      estimateShippingDays({ sellerCity: null, sellerProvince: null, destinationCity: 'Jakarta' }),
    ).toEqual({ minDays: 4, maxDays: 7 });
  });

  it('checkout mengisi metode pembayaran, status UNPAID, dan estimasi tiba', async () => {
    const res = await checkoutWith('Surabaya', 'QRIS');
    expect(res.body.paymentMethod).toBe('QRIS');
    expect(res.body.paymentStatus).toBe('UNPAID');
    expect(res.body.estimatedDaysMin).toBe(1);
    expect(res.body.estimatedDaysMax).toBe(2);

    const otherCity = await checkoutWith('Jakarta', 'COD');
    expect(otherCity.body.paymentMethod).toBe('COD');
    expect(otherCity.body.estimatedDaysMin).toBe(4);
    expect(otherCity.body.estimatedDaysMax).toBe(7);
  });

  it('PATCH pay: pemilik dapat membayar sekali, non-pemilik 403, order batal 409', async () => {
    const created = await checkoutWith('Surabaya', 'BANK_TRANSFER');
    const orderId = created.body.id as string;

    await server().patch(`/api/orders/${orderId}/pay`).set(bearer(otherCustomer.token)).expect(403);

    const paid = await server().patch(`/api/orders/${orderId}/pay`).set(bearer(customer.token)).expect(200);
    expect(paid.body.paymentStatus).toBe('PAID');
    expect(paid.body.paidAt).toEqual(expect.any(String));

    await server().patch(`/api/orders/${orderId}/pay`).set(bearer(customer.token)).expect(409);

    await prisma.order.update({ where: { id: orderId }, data: { status: 'CANCELLED', paymentStatus: 'UNPAID' } });
    await server().patch(`/api/orders/${orderId}/pay`).set(bearer(customer.token)).expect(409);
  });
});
