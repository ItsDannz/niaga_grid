import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';

const PASSWORD = 'Password123';
const server = () => request(app.getHttpServer());

const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(32),
]);
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
const WEBP = Buffer.concat([
  Buffer.from('RIFF', 'ascii'),
  Buffer.from([0x20, 0x00, 0x00, 0x00]),
  Buffer.from('WEBP', 'ascii'),
  Buffer.alloc(32),
]);

let app: INestApplication;
let prisma: PrismaService;
let uploadDirPath: string;
let seller: { token: string; id: string };
let otherSeller: { token: string; id: string };
let customer: { token: string };
let categoryId: string;

async function register(role: Role): Promise<{ token: string; id: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@uploads.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: `Pengguna ${role}`, email, password: PASSWORD, role })
    .expect(201);
  return { token: res.body.accessToken as string, id: res.body.user.id as string };
}

function bearer(token: string): { Authorization: string } {
  return { Authorization: `Bearer ${token}` };
}

async function createProduct(sellerId = seller.id): Promise<string> {
  const suffix = randomUUID().slice(0, 8);
  const product = await prisma.product.create({
    data: {
      sellerId,
      categoryId,
      name: `Produk Upload ${suffix}`,
      slug: `produk-upload-${suffix}`,
      description: 'Produk untuk pengujian upload.',
      price: 10000,
      stock: 5,
      sku: `UPL-${suffix.toUpperCase()}`,
    },
    select: { id: true },
  });
  return product.id;
}

function uploadImage(
  productId: string,
  token: string,
  buffer: Buffer = PNG,
  filename = 'gambar.png',
  contentType = 'image/png',
) {
  return server()
    .post(`/api/products/${productId}/images`)
    .set(bearer(token))
    .attach('image', buffer, { filename, contentType });
}

beforeAll(async () => {
  uploadDirPath = await mkdtemp(join(tmpdir(), 'fp-uploads-'));
  process.env.UPLOAD_DIR = uploadDirPath;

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

  const suffix = randomUUID().slice(0, 8);
  const category = await prisma.category.create({
    data: { name: `Kategori ${suffix}`, slug: `kategori-${suffix}` },
  });
  categoryId = category.id;

  await rm(uploadDirPath, { recursive: true, force: true });
  await mkdir(uploadDirPath, { recursive: true });
});

afterAll(async () => {
  await app.close();
  await rm(uploadDirPath, { recursive: true, force: true });
});

describe('POST /api/products/:id/images', () => {
  it('mengunggah PNG: 201, nama acak, order 0, dan file dapat disajikan publik', async () => {
    const productId = await createProduct();
    const res = await uploadImage(productId, seller.token).expect(201);

    expect(res.body).toEqual({
      id: expect.any(String),
      productId,
      path: expect.stringMatching(/^[a-f0-9]{32}\.png$/),
      alt: '',
      order: 0,
    });
    expect(existsSync(join(uploadDirPath, res.body.path))).toBe(true);

    const file = await server().get(`/api/uploads/${res.body.path}`).expect(200);
    expect(file.headers['content-type']).toMatch(/image\/png/);
    expect(file.headers['x-content-type-options']).toBe('nosniff');
  });

  it('menerima JPEG dan WEBP dengan ekstensi dari magic bytes', async () => {
    const productId = await createProduct();

    const jpeg = await uploadImage(productId, seller.token, JPEG, 'gambar.jpeg', 'image/jpeg').expect(
      201,
    );
    expect(jpeg.body.path).toMatch(/^[a-f0-9]{32}\.jpg$/);

    const webp = await uploadImage(productId, seller.token, WEBP, 'gambar.webp', 'image/webp').expect(
      201,
    );
    expect(webp.body.path).toMatch(/^[a-f0-9]{32}\.webp$/);
    expect(webp.body.order).toBe(1);
  });

  it('menolak file yang bukan gambar (magic bytes) dengan 400', async () => {
    const productId = await createProduct();
    await uploadImage(
      productId,
      seller.token,
      Buffer.from('bukan gambar'),
      'palsu.png',
      'image/png',
    ).expect(400);
    expect((await readdir(uploadDirPath)).filter((file) => file.endsWith('.tmp'))).toEqual([]);
  });

  it('menolak mimetype non-image dengan 400', async () => {
    const productId = await createProduct();
    await uploadImage(productId, seller.token, Buffer.from('teks'), 'catatan.txt', 'text/plain').expect(
      400,
    );
  });

  it('menolak file tanpa field image dengan 400', async () => {
    const productId = await createProduct();
    await server()
      .post(`/api/products/${productId}/images`)
      .set(bearer(seller.token))
      .field('catatan', 'tanpa file')
      .expect(400);
  });

  it('menolak file lebih dari 5 MB dengan 413', async () => {
    const productId = await createProduct();
    const terlaluBesar = Buffer.concat([PNG, Buffer.alloc(5 * 1024 * 1024)]);
    const res = await uploadImage(productId, seller.token, terlaluBesar).expect(413);
    expect(res.body).toEqual(
      expect.objectContaining({ statusCode: 413, error: 'Payload Too Large' }),
    );
    expect((await readdir(uploadDirPath)).filter((file) => file.endsWith('.tmp'))).toEqual([]);
  });

  it('menolak gambar keenam dengan 400', async () => {
    const productId = await createProduct();
    for (let index = 0; index < 5; index += 1) {
      await uploadImage(productId, seller.token).expect(201);
    }
    const res = await uploadImage(productId, seller.token).expect(400);
    expect(res.body.message).toContain('Maksimal 5 gambar');
  });

  it('menegakkan auth dan kepemilikan produk', async () => {
    const productId = await createProduct();

    await server()
      .post(`/api/products/${productId}/images`)
      .attach('image', PNG, { filename: 'a.png', contentType: 'image/png' })
      .expect(401);

    await uploadImage(productId, customer.token).expect(403);
    await uploadImage(productId, otherSeller.token).expect(403);
    await uploadImage(randomUUID(), seller.token).expect(404);
  });
});

describe('DELETE /api/products/:id/images/:imageId', () => {
  it('menghapus record dan file gambar', async () => {
    const productId = await createProduct();
    const uploaded = await uploadImage(productId, seller.token).expect(201);
    const filePath = join(uploadDirPath, uploaded.body.path);

    const res = await server()
      .delete(`/api/products/${productId}/images/${uploaded.body.id}`)
      .set(bearer(seller.token))
      .expect(200);

    expect(res.body).toEqual({ message: 'Gambar dihapus' });
    expect(existsSync(filePath)).toBe(false);
    expect(
      await prisma.productImage.findUnique({ where: { id: uploaded.body.id } }),
    ).toBeNull();

    await server()
      .delete(`/api/products/${productId}/images/${uploaded.body.id}`)
      .set(bearer(seller.token))
      .expect(404);
  });

  it('menolak non-pemilik 403 dan tanpa token 401', async () => {
    const productId = await createProduct();
    const uploaded = await uploadImage(productId, seller.token).expect(201);

    await server()
      .delete(`/api/products/${productId}/images/${uploaded.body.id}`)
      .set(bearer(otherSeller.token))
      .expect(403);
    await server()
      .delete(`/api/products/${productId}/images/${uploaded.body.id}`)
      .expect(401);
  });
});

describe('GET /api/uploads/:filename', () => {
  it('mengembalikan 404 untuk nama file tidak aman atau tidak ada', async () => {
    await server().get('/api/uploads/..%2F..%2Fpackage.json').expect(404);
    await server().get('/api/uploads/bukan-gambar.txt').expect(404);
    await server().get(`/api/uploads/${'a'.repeat(32)}.png`).expect(404);
  });
});

describe('hapus produk', () => {
  it('menghapus seluruh file gambar produk', async () => {
    const productId = await createProduct();
    const uploaded = await uploadImage(productId, seller.token).expect(201);
    const filePath = join(uploadDirPath, uploaded.body.path);
    expect(existsSync(filePath)).toBe(true);

    await server()
      .delete(`/api/products/${productId}`)
      .set(bearer(seller.token))
      .expect(200);

    expect(existsSync(filePath)).toBe(false);
  });
});
