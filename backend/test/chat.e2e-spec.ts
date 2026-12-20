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
let otherSeller: { token: string; id: string };
let customer: { token: string; id: string };
let otherCustomer: { token: string; id: string };
let productId: string;

async function register(role: Role): Promise<{ token: string; id: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@chat.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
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
  otherCustomer = await register(Role.CUSTOMER);
});

beforeEach(async () => {
  await prisma.message.deleteMany();
  await prisma.conversation.deleteMany();
  await prisma.review.deleteMany();
  await prisma.wishlistItem.deleteMany();
  await prisma.userVoucher.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.cartItem.deleteMany();
  await prisma.productImage.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();

  const category = await prisma.category.create({
    data: { name: 'Elektronik', slug: `elektronik-${randomUUID().slice(0, 6)}` },
  });
  const product = await prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId: category.id,
      name: 'Produk Chat',
      slug: `produk-chat-${randomUUID().slice(0, 8)}`,
      description: 'Deskripsi',
      price: 25000,
      stock: 10,
      sku: `CHT-${randomUUID().slice(0, 8).toUpperCase()}`,
    },
  });
  productId = product.id;
});

afterAll(async () => {
  await app.close();
});

describe('Chat penjual & pembeli', () => {
  it('menolak tanpa token (401) dan seller tidak dapat membuat percakapan baru (403)', async () => {
    await server().get('/api/chat/conversations').expect(401);
    await server()
      .post('/api/chat/conversations')
      .set(bearer(seller.token))
      .send({ sellerId: otherSeller.id })
      .expect(403);
  });

  it('customer memulai percakapan dengan produk; percakapan yang sama dipakai ulang', async () => {
    const created = await server()
      .post('/api/chat/conversations')
      .set(bearer(customer.token))
      .send({ sellerId: seller.id, productId })
      .expect(201);
    expect(created.body).toMatchObject({
      otherParty: { id: seller.id, name: 'Pengguna SELLER', role: 'SELLER' },
      product: { id: productId, name: 'Produk Chat' },
      lastMessage: null,
      unreadCount: 0,
    });

    const again = await server()
      .post('/api/chat/conversations')
      .set(bearer(customer.token))
      .send({ sellerId: seller.id, productId })
      .expect(201);
    expect(again.body.id).toBe(created.body.id);

    const other = await server()
      .post('/api/chat/conversations')
      .set(bearer(otherCustomer.token))
      .send({ sellerId: seller.id })
      .expect(201);
    expect(other.body.product).toBeNull();
    const attached = await server()
      .post('/api/chat/conversations')
      .set(bearer(otherCustomer.token))
      .send({ sellerId: seller.id, productId })
      .expect(201);
    expect(attached.body.id).toBe(other.body.id);
    expect(attached.body.product).toMatchObject({ id: productId });

    await server()
      .post('/api/chat/conversations')
      .set(bearer(customer.token))
      .send({ sellerId: randomUUID() })
      .expect(404);
    await server()
      .post('/api/chat/conversations')
      .set(bearer(customer.token))
      .send({ sellerId: otherSeller.id, productId })
      .expect(400);
    await server()
      .post('/api/chat/conversations')
      .set(bearer(otherCustomer.token))
      .send({ sellerId: seller.id, productId: randomUUID() })
      .expect(404);
  });

  it('customer dan seller saling mengirim pesan, unread & read dihitung per peserta', async () => {
    const created = await server()
      .post('/api/chat/conversations')
      .set(bearer(customer.token))
      .send({ sellerId: seller.id, productId })
      .expect(201);
    const id = created.body.id as string;

    await server()
      .post(`/api/chat/conversations/${id}/messages`)
      .set(bearer(customer.token))
      .send({ body: '   ' })
      .expect(400);
    await server()
      .post(`/api/chat/conversations/${id}/messages`)
      .set(bearer(customer.token))
      .send({ body: 'x'.repeat(2001) })
      .expect(400);
    await server()
      .post(`/api/chat/conversations/${id}/messages`)
      .set(bearer(otherCustomer.token))
      .send({ body: 'Mencuri akses' })
      .expect(403);

    const sent = await server()
      .post(`/api/chat/conversations/${id}/messages`)
      .set(bearer(customer.token))
      .send({ body: '  Halo, apakah stok tersedia?  ' })
      .expect(201);
    expect(sent.body).toMatchObject({ body: 'Halo, apakah stok tersedia?', isMine: true, readAt: null });

    const sellerList = await server().get('/api/chat/conversations').set(bearer(seller.token)).expect(200);
    expect(sellerList.body).toHaveLength(1);
    expect(sellerList.body[0]).toMatchObject({
      id,
      otherParty: { id: customer.id, role: 'CUSTOMER' },
      unreadCount: 1,
      lastMessage: { body: 'Halo, apakah stok tersedia?', isMine: false },
    });

    const messages = await server()
      .get(`/api/chat/conversations/${id}/messages`)
      .set(bearer(seller.token))
      .expect(200);
    expect(messages.body.messages).toHaveLength(1);
    expect(messages.body.messages[0]).toMatchObject({
      body: 'Halo, apakah stok tersedia?',
      isMine: false,
    });
    expect(messages.body.messages[0].readAt).toEqual(expect.any(String));

    const afterRead = await server().get('/api/chat/conversations').set(bearer(seller.token)).expect(200);
    expect(afterRead.body[0].unreadCount).toBe(0);

    const reply = await server()
      .post(`/api/chat/conversations/${id}/messages`)
      .set(bearer(seller.token))
      .send({ body: 'Tersedia, silakan dipesan.' })
      .expect(201);
    expect(reply.body).toMatchObject({ isMine: true });

    const customerList = await server().get('/api/chat/conversations').set(bearer(customer.token)).expect(200);
    expect(customerList.body[0]).toMatchObject({
      unreadCount: 1,
      otherParty: { id: seller.id, role: 'SELLER' },
      lastMessage: { body: 'Tersedia, silakan dipesan.', isMine: false },
    });

    const thread = await server()
      .get(`/api/chat/conversations/${id}/messages`)
      .set(bearer(customer.token))
      .expect(200);
    expect(thread.body.messages.map((message: { body: string }) => message.body)).toEqual([
      'Halo, apakah stok tersedia?',
      'Tersedia, silakan dipesan.',
    ]);

    await server()
      .get(`/api/chat/conversations/${randomUUID()}/messages`)
      .set(bearer(customer.token))
      .expect(404);
  });
});
