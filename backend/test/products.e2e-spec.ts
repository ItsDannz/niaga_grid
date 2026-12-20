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
let otherSeller: { token: string; id: string };
let customer: { token: string };
let category: { id: string; slug: string; name: string };
let seq = 0;

async function register(role: Role): Promise<{ token: string; id: string }> {
  const email = `${role.toLowerCase()}-${randomUUID()}@products.test`;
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
): Promise<{ id: string; slug: string }> {
  seq += 1;
  const product = await prisma.product.create({
    data: {
      sellerId: seller.id,
      categoryId: category.id,
      name: `Produk ${seq}`,
      slug: `produk-${seq}`,
      description: `Deskripsi produk ${seq}`,
      price: seq * 1000,
      stock: 10,
      sku: `SKU-${seq}-${randomUUID().slice(0, 6).toUpperCase()}`,
      ...overrides,
    },
    select: { id: true, slug: true },
  });
  return product;
}

function validPayload(): {
  name: string;
  description: string;
  price: number;
  stock: number;
  categoryId: string;
} {
  return {
    name: `Headphone ${randomUUID().slice(0, 6)}`,
    description: 'Headphone nirkabel dengan peredam bising.',
    price: 150000,
    stock: 10,
    categoryId: category.id,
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

  const created = await prisma.category.create({
    data: { name: `Elektronik ${randomUUID().slice(0, 4)}`, slug: `elektronik-${randomUUID().slice(0, 8)}` },
  });
  category = { id: created.id, slug: created.slug, name: created.name };
});

afterAll(async () => {
  await app.close();
});

describe('GET /api/categories', () => {
  it('mengembalikan daftar kategori terurut nama tanpa autentikasi', async () => {
    await prisma.category.create({ data: { name: 'Zeta', slug: 'zeta' } });
    await prisma.category.create({ data: { name: 'Alpha', slug: 'alpha' } });
    const res = await server().get('/api/categories').expect(200);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data.map((item: { name: string }) => item.name)).toEqual([
      category.name,
      'Alpha',
      'Zeta',
    ].sort());
    expect(res.body.data[0]).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        name: expect.any(String),
        slug: expect.any(String),
        createdAt: expect.any(String),
      }),
    );
  });
});

describe('POST /api/products', () => {
  it('membuat produk 201 dengan slug & SKU otomatis dan tanpa gambar', async () => {
    const payload = { ...validPayload(), name: '  Headphone Putih  ' };
    const res = await server()
      .post('/api/products')
      .set(bearer(seller.token))
      .send(payload)
      .expect(201);

    expect(res.body).toEqual(
      expect.objectContaining({
        id: expect.any(String),
        sellerId: seller.id,
        categoryId: category.id,
        name: 'Headphone Putih',
        slug: 'headphone-putih',
        description: payload.description,
        price: 150000,
        stock: 10,
        sku: expect.stringMatching(/^ELE-HEADPHON-[A-F0-9]{4}$/),
        soldCount: 0,
        isActive: true,
        images: [],
      }),
    );
    expect(res.body.category).toEqual(
      expect.objectContaining({ id: category.id, name: category.name, slug: category.slug }),
    );
  });

  it('membuat slug unik saat nama produk sama', async () => {
    const payload = { ...validPayload(), name: 'Produk Duplikat' };
    const first = await server()
      .post('/api/products')
      .set(bearer(seller.token))
      .send(payload)
      .expect(201);
    const second = await server()
      .post('/api/products')
      .set(bearer(seller.token))
      .send(payload)
      .expect(201);

    expect(first.body.slug).toBe('produk-duplikat');
    expect(second.body.slug).toMatch(/^produk-duplikat-[a-f0-9]{4}$/);
    expect(second.body.sku).not.toBe(first.body.sku);
  });

  it('menolak tanpa token (401) dan role CUSTOMER (403)', async () => {
    await server().post('/api/products').send(validPayload()).expect(401);
    await server()
      .post('/api/products')
      .set(bearer(customer.token))
      .send(validPayload())
      .expect(403);
  });

  it.each([
    ['name kosong', () => ({ ...validPayload(), name: '   ' })],
    ['description kosong', () => ({ ...validPayload(), description: '' })],
    ['price 0', () => ({ ...validPayload(), price: 0 })],
    ['stock negatif', () => ({ ...validPayload(), stock: -1 })],
    ['price berupa string', () => ({ ...validPayload(), price: '1000' })],
    ['categoryId bukan UUID', () => ({ ...validPayload(), categoryId: 'bukan-uuid' })],
    ['properti asing', () => ({ ...validPayload(), hacker: true })],
  ])('menolak payload %s dengan 400', async (_label, buildPayload) => {
    const payload = buildPayload();
    const res = await server()
      .post('/api/products')
      .set(bearer(seller.token))
      .send(payload)
      .expect(400);
    expect(res.body).toEqual(
      expect.objectContaining({
        statusCode: 400,
        error: 'Bad Request',
        path: '/api/products',
      }),
    );
  });

  it('menolak kategori yang tidak ada dengan 400', async () => {
    await server()
      .post('/api/products')
      .set(bearer(seller.token))
      .send({ ...validPayload(), categoryId: randomUUID() })
      .expect(400);
  });
});

describe('GET /api/products (katalog publik)', () => {
  it('hanya menampilkan produk aktif dan memetakan thumbnail', async () => {
    const active = await seedProduct({ name: 'Aktif', isActive: true });
    await seedProduct({ name: 'Nonaktif', isActive: false });
    await prisma.productImage.create({
      data: { productId: active.id, path: 'aaaabbbbcccc.png', alt: '', order: 0 },
    });

    const res = await server().get('/api/products').expect(200);
    expect(res.body.meta).toEqual({ total: 1, page: 1, limit: 12, totalPages: 1 });
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0]).toEqual(
      expect.objectContaining({
        id: active.id,
        name: 'Aktif',
        thumbnail: 'aaaabbbbcccc.png',
        category: expect.objectContaining({ id: category.id }),
      }),
    );
  });

  it('mencari q pada nama/deskripsi secara case-insensitive', async () => {
    await seedProduct({ name: 'Lampu Belajar' });
    await seedProduct({ name: 'Kursi Kayu', description: 'Cocok untuk ruang baca' });

    const byName = await server().get('/api/products?q=LAMPU').expect(200);
    expect(byName.body.data).toHaveLength(1);
    expect(byName.body.data[0].name).toBe('Lampu Belajar');

    const byDescription = await server().get('/api/products?q=ruang').expect(200);
    expect(byDescription.body.data).toHaveLength(1);
    expect(byDescription.body.data[0].name).toBe('Kursi Kayu');
  });

  it('memfilter kategori, rentang harga, dan ketersediaan stok', async () => {
    const otherCategory = await prisma.category.create({
      data: { name: 'Fashion', slug: 'fashion' },
    });
    await seedProduct({ name: 'Murah', price: 1000, stock: 5 });
    await seedProduct({ name: 'Mahal', price: 500000, stock: 0 });
    await seedProduct({ name: 'Lain', categoryId: otherCategory.id, price: 2000, stock: 3 });

    const byCategory = await server()
      .get(`/api/products?category=${category.slug}`)
      .expect(200);
    expect(byCategory.body.data).toHaveLength(2);

    const byPrice = await server()
      .get('/api/products?minPrice=1500&maxPrice=100000')
      .expect(200);
    expect(byPrice.body.data).toHaveLength(1);
    expect(byPrice.body.data[0].name).toBe('Lain');

    const inStock = await server().get('/api/products?inStock=true').expect(200);
    expect(inStock.body.data.map((item: { name: string }) => item.name).sort()).toEqual([
      'Lain',
      'Murah',
    ]);

    const outOfStock = await server().get('/api/products?inStock=false').expect(200);
    expect(outOfStock.body.data.map((item: { name: string }) => item.name)).toEqual(['Mahal']);
  });

  it('mengurutkan sesuai whitelist sort', async () => {
    await seedProduct({ name: 'Tengah', price: 2000, soldCount: 5 });
    await seedProduct({ name: 'Termurah', price: 1000, soldCount: 1 });
    await seedProduct({ name: 'Termahal', price: 3000, soldCount: 10 });

    const asc = await server().get('/api/products?sort=price_asc').expect(200);
    expect(asc.body.data.map((item: { price: number }) => item.price)).toEqual([
      1000, 2000, 3000,
    ]);

    const desc = await server().get('/api/products?sort=price_desc').expect(200);
    expect(desc.body.data.map((item: { price: number }) => item.price)).toEqual([
      3000, 2000, 1000,
    ]);

    const popular = await server().get('/api/products?sort=popular').expect(200);
    expect(popular.body.data[0].name).toBe('Termahal');
  });

  it('membagi hasil dengan pagination dan meta yang benar', async () => {
    await seedProduct();
    await seedProduct();
    await seedProduct();

    const page1 = await server().get('/api/products?page=1&limit=2').expect(200);
    expect(page1.body.data).toHaveLength(2);
    expect(page1.body.meta).toEqual({ total: 3, page: 1, limit: 2, totalPages: 2 });

    const page2 = await server().get('/api/products?page=2&limit=2').expect(200);
    expect(page2.body.data).toHaveLength(1);
    expect(page2.body.meta.page).toBe(2);
  });

  it.each([
    ['sort di luar whitelist', '/api/products?sort=termurah'],
    ['limit lebih dari 50', '/api/products?limit=51'],
    ['limit nol', '/api/products?limit=0'],
    ['page nol', '/api/products?page=0'],
    ['minPrice negatif', '/api/products?minPrice=-1'],
    ['query asing', '/api/products?foo=bar'],
    ['rentang harga terbalik', '/api/products?minPrice=500&maxPrice=100'],
  ])('menolak query %s dengan 400', async (_label, url) => {
    const res = await server().get(url).expect(400);
    expect(res.body.statusCode).toBe(400);
  });
});

describe('GET /api/products/:slug', () => {
  it('mengembalikan detail produk aktif beserta gambar', async () => {
    const created = await seedProduct({ name: 'Detail Produk' });
    await prisma.productImage.create({
      data: { productId: created.id, path: 'first.png', alt: 'gambar', order: 0 },
    });
    await prisma.productImage.create({
      data: { productId: created.id, path: 'second.webp', alt: '', order: 1 },
    });

    const res = await server().get(`/api/products/${created.slug}`).expect(200);
    expect(res.body).toEqual(
      expect.objectContaining({
        id: created.id,
        slug: created.slug,
        sku: expect.any(String),
        category: expect.objectContaining({ id: category.id }),
      }),
    );
    expect(res.body.images.map((image: { path: string }) => image.path)).toEqual([
      'first.png',
      'second.webp',
    ]);
  });

  it('mengembalikan 404 untuk slug tidak ada dan produk non-aktif', async () => {
    const inactive = await seedProduct({ isActive: false });
    await server().get('/api/products/tidak-ada').expect(404);
    const res = await server().get(`/api/products/${inactive.slug}`).expect(404);
    expect(res.body.statusCode).toBe(404);
  });
});

describe('GET /api/seller/products', () => {
  it('hanya menampilkan produk milik seller termasuk yang non-aktif', async () => {
    await seedProduct({ name: 'Milik Sendiri' });
    await seedProduct({ name: 'Milik Sendiri Nonaktif', isActive: false });
    await seedProduct({ name: 'Milik Lain', sellerId: otherSeller.id });

    const res = await server()
      .get('/api/seller/products')
      .set(bearer(seller.token))
      .expect(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data.map((item: { name: string }) => item.name).sort()).toEqual([
      'Milik Sendiri',
      'Milik Sendiri Nonaktif',
    ]);
  });

  it('memfilter q dan isActive serta menolak akses tidak sah', async () => {
    await seedProduct({ name: 'Aktif Dicari', isActive: true });
    await seedProduct({ name: 'Nonaktif Dicari', isActive: false });

    const filtered = await server()
      .get('/api/seller/products?q=dicari&isActive=false')
      .set(bearer(seller.token))
      .expect(200);
    expect(filtered.body.data).toHaveLength(1);
    expect(filtered.body.data[0].name).toBe('Nonaktif Dicari');

    await server().get('/api/seller/products').expect(401);
    await server()
      .get('/api/seller/products')
      .set(bearer(customer.token))
      .expect(403);
  });
});

describe('GET /api/seller/products/:id', () => {
  it('mengembalikan detail milik sendiri dan menolak pemilik lain', async () => {
    const own = await seedProduct();

    const ok = await server()
      .get(`/api/seller/products/${own.id}`)
      .set(bearer(seller.token))
      .expect(200);
    expect(ok.body.id).toBe(own.id);

    await server()
      .get(`/api/seller/products/${own.id}`)
      .set(bearer(otherSeller.token))
      .expect(403);
  });

  it('mengembalikan 404 untuk id tidak ada', async () => {
    await server()
      .get(`/api/seller/products/${randomUUID()}`)
      .set(bearer(seller.token))
      .expect(404);
  });
});

describe('PATCH /api/products/:id', () => {
  it('memperbarui sebagian field dan meregenerasi slug saat nama berubah', async () => {
    const product = await seedProduct({ name: 'Nama Lama', price: 1000, stock: 3 });

    const res = await server()
      .patch(`/api/products/${product.id}`)
      .set(bearer(seller.token))
      .send({ name: 'Nama Baru', price: 2500, isActive: false })
      .expect(200);

    expect(res.body).toEqual(
      expect.objectContaining({
        name: 'Nama Baru',
        slug: 'nama-baru',
        price: 2500,
        stock: 3,
        isActive: false,
      }),
    );
  });

  it('menolak non-pemilik 403, id tidak ada 404, dan payload invalid 400', async () => {
    const product = await seedProduct();

    await server()
      .patch(`/api/products/${product.id}`)
      .set(bearer(otherSeller.token))
      .send({ price: 999 })
      .expect(403);

    await server()
      .patch(`/api/products/${randomUUID()}`)
      .set(bearer(seller.token))
      .send({ price: 999 })
      .expect(404);

    await server()
      .patch(`/api/products/${product.id}`)
      .set(bearer(seller.token))
      .send({ price: 0 })
      .expect(400);
  });

  it('menolak kategori tidak ada saat memperbarui', async () => {
    const product = await seedProduct();
    await server()
      .patch(`/api/products/${product.id}`)
      .set(bearer(seller.token))
      .send({ categoryId: randomUUID() })
      .expect(400);
  });

  it('mengembalikan detail tanpa perubahan untuk body kosong', async () => {
    const product = await seedProduct();
    const res = await server()
      .patch(`/api/products/${product.id}`)
      .set(bearer(seller.token))
      .send({})
      .expect(200);
    expect(res.body.id).toBe(product.id);
  });
});

describe('DELETE /api/products/:id', () => {
  it('menghapus produk milik sendiri dan mengembalikan pesan', async () => {
    const product = await seedProduct();
    const res = await server()
      .delete(`/api/products/${product.id}`)
      .set(bearer(seller.token))
      .expect(200);
    expect(res.body).toEqual({ message: 'Produk dihapus' });
    expect(await prisma.product.findUnique({ where: { id: product.id } })).toBeNull();
  });

  it('menolak non-pemilik 403 dan id tidak ada 404', async () => {
    const product = await seedProduct();
    await server()
      .delete(`/api/products/${product.id}`)
      .set(bearer(otherSeller.token))
      .expect(403);
    await server()
      .delete(`/api/products/${randomUUID()}`)
      .set(bearer(seller.token))
      .expect(404);
  });
});
