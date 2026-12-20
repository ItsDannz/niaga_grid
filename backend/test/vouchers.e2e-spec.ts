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
let seller: { token: string; id: string };
let customer: { token: string; id: string };
let other: { token: string; id: string };
let categoryId: string;
let productId: string;

async function register(role: Role): Promise<{ token: string; id: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@voucher.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

async function addCartItem(token: string, qty = 1): Promise<void> {
  await server()
    .post('/api/cart/items')
    .set(bearer(token))
    .send({ productId, qty })
    .expect(201);
}

function orderPayload(overrides: Record<string, unknown> = {}) {
  return {
    shippingName: 'Pembeli Uji',
    shippingPhone: '081234567890',
    shippingAddress: 'Jl. Merdeka No. 1',
    shippingCity: 'Surabaya',
    shippingPostalCode: '60111',
    ...overrides,
  };
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  prisma = app.get(PrismaService);

  seller = await register(Role.SELLER);
  customer = await register(Role.CUSTOMER);
  other = await register(Role.CUSTOMER);
});

beforeEach(async () => {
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

  await prisma.user.update({
    where: { id: seller.id },
    data: {
      avatar: null,
      storeAddress: 'Jl. Raya Darmo No. 10',
      storeDescription: null,
      storeCity: 'Surabaya',
      storeProvince: 'Jawa Timur',
    },
  });
  await prisma.voucherDefinition.createMany({
    data: [
      {
        code: 'GRATIS-ONGKIR',
        title: 'Gratis Ongkir Harian',
        description: 'Potongan ongkir hingga Rp15.000',
        discountAmount: 15000,
        validDays: 1,
        isDaily: true,
      },
      {
        code: 'ONGKIR10K',
        title: 'Potongan Ongkir Rp10.000',
        description: 'Potongan ongkir Rp10.000',
        discountAmount: 10000,
        validDays: 14,
        isDaily: false,
      },
      {
        code: 'BARANG10K',
        title: 'Diskon Barang Rp10.000',
        description: 'Potongan harga barang Rp10.000',
        scope: 'PRODUCT',
        discountAmount: 10000,
        validDays: 14,
        isDaily: false,
      },
      {
        code: 'NONAKTIF',
        title: 'Voucher nonaktif',
        discountAmount: 5000,
        validDays: 7,
        isDaily: false,
        isActive: false,
      },
    ],
  });
  const category = await prisma.category.create({
    data: { name: 'Elektronik', slug: `elektronik-${randomUUID().slice(0, 6)}` },
  });
  categoryId = category.id;
  const product = await prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId,
      name: 'Produk Voucher',
      slug: `produk-voucher-${randomUUID().slice(0, 8)}`,
      description: 'Deskripsi',
      price: 50000,
      stock: 20,
      sku: `VCR-${randomUUID().slice(0, 8).toUpperCase()}`,
    },
  });
  productId = product.id;
});

afterAll(async () => {
  await app.close();
});

describe('Voucher / kupon', () => {
  it('menolak tanpa token (401) dan seller (403)', async () => {
    await server().get('/api/vouchers').expect(401);
    await server().get('/api/vouchers').set(bearer(seller.token)).expect(403);
    await server().post('/api/vouchers/daily-claim').set(bearer(seller.token)).expect(403);
    await server().post('/api/vouchers/redeem').set(bearer(seller.token)).send({ code: 'ONGKIR10K' }).expect(403);
  });

  it('klaim kupon harian hanya 1x sehari dan menampilkan masa berlaku', async () => {
    const initial = await server().get('/api/vouchers').set(bearer(customer.token)).expect(200);
    expect(initial.body.daily).toMatchObject({ code: 'GRATIS-ONGKIR', claimedToday: false, discountAmount: 15000 });
    expect(initial.body.vouchers).toEqual([]);

    const claimed = await server().post('/api/vouchers/daily-claim').set(bearer(customer.token)).expect(201);
    expect(claimed.body.daily.claimedToday).toBe(true);
    expect(claimed.body.vouchers).toHaveLength(1);
    expect(claimed.body.vouchers[0]).toMatchObject({
      code: 'GRATIS-ONGKIR',
      discountAmount: 15000,
      status: 'AVAILABLE',
      usedAt: null,
    });
    expect(new Date(claimed.body.vouchers[0].expiresAt).getTime()).toBeGreaterThan(Date.now());

    await server().post('/api/vouchers/daily-claim').set(bearer(customer.token)).expect(409);
  });

  it('tukar kode redeem: validasi, duplikat, kode harian, dan kode tidak dikenal', async () => {
    await server().post('/api/vouchers/redeem').set(bearer(customer.token)).send({ code: '   ' }).expect(400);
    await server().post('/api/vouchers/redeem').set(bearer(customer.token)).send({ code: 'TIDAKADA' }).expect(404);
    await server().post('/api/vouchers/redeem').set(bearer(customer.token)).send({ code: 'NONAKTIF' }).expect(404);
    await server().post('/api/vouchers/redeem').set(bearer(customer.token)).send({ code: 'GRATIS-ONGKIR' }).expect(400);

    const redeemed = await server()
      .post('/api/vouchers/redeem')
      .set(bearer(customer.token))
      .send({ code: ' ongkir10k ' })
      .expect(201);
    expect(redeemed.body.vouchers[0]).toMatchObject({ code: 'ONGKIR10K', status: 'AVAILABLE' });

    await server().post('/api/vouchers/redeem').set(bearer(customer.token)).send({ code: 'ONGKIR10K' }).expect(409);
  });

  it('estimasi ongkir per toko lewat endpoint /api/shipping/estimate', async () => {
    await server().post('/api/shipping/estimate').set(bearer(customer.token)).send({ shippingCity: 'Surabaya' }).expect(400);
    await server().post('/api/shipping/estimate').set(bearer(seller.token)).send({ shippingCity: 'Surabaya' }).expect(403);

    await addCartItem(customer.token, 2);
    const res = await server()
      .post('/api/shipping/estimate')
      .set(bearer(customer.token))
      .send({ shippingCity: 'Surabaya' })
      .expect(201);
    expect(res.body).toMatchObject({
      subtotal: 100000,
      shippingCost: 10000,
      total: 110000,
      estimatedDaysMin: 1,
      estimatedDaysMax: 2,
    });
    expect(res.body.groups[0]).toMatchObject({
      sellerId: seller.id,
      sellerName: 'Pengguna SELLER',
      storeCity: 'Surabaya',
      itemCount: 2,
      shippingCost: 10000,
    });
  });

  it('checkout memakai voucher: diskon membatasi ongkir, total diperbarui, voucher jadi terpakai, cancel mengembalikan', async () => {
    const claimed = await server().post('/api/vouchers/daily-claim').set(bearer(customer.token)).expect(201);
    const voucherId = claimed.body.vouchers[0].id as string;

    await addCartItem(customer.token, 1);
    const order = await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload({ shippingCity: 'Jakarta', userVoucherId: voucherId }))
      .expect(201);
    expect(order.body).toMatchObject({
      subtotal: 50000,
      shippingCost: 30000,
      discount: 15000,
      voucherCode: 'GRATIS-ONGKIR',
      total: 65000,
    });

    const mine = await server().get('/api/vouchers').set(bearer(customer.token)).expect(200);
    expect(mine.body.vouchers[0]).toMatchObject({ status: 'USED' });
    expect(mine.body.vouchers[0].usedAt).toEqual(expect.any(String));

    await addCartItem(customer.token, 1);
    await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload({ shippingCity: 'Jakarta', userVoucherId: voucherId }))
      .expect(409);

    const cancelled = await server()
      .patch(`/api/orders/${order.body.id}/cancel`)
      .set(bearer(customer.token))
      .expect(200);
    expect(cancelled.body.status).toBe('CANCELLED');

    const restored = await server().get('/api/vouchers').set(bearer(customer.token)).expect(200);
    expect(restored.body.vouchers[0]).toMatchObject({ status: 'AVAILABLE', usedAt: null });

    const reordered = await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload({ shippingCity: 'Surabaya', userVoucherId: voucherId }))
      .expect(201);
    expect(reordered.body).toMatchObject({
      shippingCost: 10000,
      discount: 10000,
      total: 50000,
    });
  });

  it('checkout memakai kupon diskon barang: memotong subtotal dan dibatasi subtotal', async () => {
    const redeemed = await server()
      .post('/api/vouchers/redeem')
      .set(bearer(customer.token))
      .send({ code: 'BARANG10K' })
      .expect(201);
    const voucher = redeemed.body.vouchers[0];
    expect(voucher).toMatchObject({ code: 'BARANG10K', scope: 'PRODUCT', status: 'AVAILABLE' });

    await addCartItem(customer.token, 1);
    const order = await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload({ shippingCity: 'Surabaya', userVoucherId: voucher.id }))
      .expect(201);
    expect(order.body).toMatchObject({
      subtotal: 50000,
      shippingCost: 10000,
      discount: 10000,
      voucherCode: 'BARANG10K',
      voucherScope: 'PRODUCT',
      total: 50000,
    });

    const bigVoucher = await prisma.voucherDefinition.create({
      data: {
        code: 'BARANGBESAR',
        title: 'Diskon Barang Besar',
        scope: 'PRODUCT',
        discountAmount: 200000,
        validDays: 7,
        isDaily: false,
      },
    });
    const otherVoucher = await prisma.userVoucher.create({
      data: { userId: other.id, voucherId: bigVoucher.id, expiresAt: new Date(Date.now() + 86400000) },
    });
    await addCartItem(other.token, 1);
    const capped = await server()
      .post('/api/orders')
      .set(bearer(other.token))
      .send(orderPayload({ shippingCity: 'Surabaya', userVoucherId: otherVoucher.id }))
      .expect(201);
    expect(capped.body).toMatchObject({
      subtotal: 50000,
      shippingCost: 10000,
      discount: 50000,
      total: 10000,
    });
  });

  it('menolak voucher milik orang lain, kedaluwarsa, dan menampilkan status EXPIRED', async () => {
    const claimed = await server().post('/api/vouchers/daily-claim').set(bearer(customer.token)).expect(201);
    const voucherId = claimed.body.vouchers[0].id as string;

    await prisma.userVoucher.update({
      where: { id: voucherId },
      data: { expiresAt: new Date(Date.now() - 60_000) },
    });
    const mine = await server().get('/api/vouchers').set(bearer(customer.token)).expect(200);
    expect(mine.body.vouchers[0].status).toBe('EXPIRED');

    await addCartItem(customer.token, 1);
    await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload({ userVoucherId: voucherId }))
      .expect(400);

    const otherVoucher = await server().post('/api/vouchers/daily-claim').set(bearer(other.token)).expect(201);
    await server()
      .post('/api/orders')
      .set(bearer(customer.token))
      .send(orderPayload({ userVoucherId: otherVoucher.body.vouchers[0].id }))
      .expect(400);
  });
});
