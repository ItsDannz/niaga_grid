import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { createHash, randomUUID } from 'node:crypto';
import request from 'supertest';
import { setupApp } from '../src/app.setup';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

const PASSWORD = 'Password123';

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

describe('API (e2e) — Milestone 1: Health & Autentikasi', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    prisma = app.get(PrismaService);

    app.get(ConfigService).set('LOGIN_RATE_LIMIT_MAX', 1000);
  });

  beforeEach(async () => {
    await prisma.orderItem.deleteMany();
    await prisma.order.deleteMany();
    await prisma.cartItem.deleteMany();
    await prisma.cart.deleteMany();
    await prisma.productImage.deleteMany();
    await prisma.product.deleteMany();
    await prisma.category.deleteMany();
    await prisma.refreshToken.deleteMany();
    await prisma.user.deleteMany();
  });

  afterAll(async () => {
    await app.close();
  });

  function extractRefreshCookie(res: request.Response): string {
    const setCookies = res.headers['set-cookie'] as unknown as string[] | undefined;
    const line = setCookies?.find((cookie) => cookie.startsWith('refresh_token='));
    expect(line).toBeDefined();
    return line!.split(';')[0];
  }

  async function registerUser(role: 'CUSTOMER' | 'SELLER'): Promise<{
    email: string;
    accessToken: string;
    refreshCookie: string;
  }> {
    const email = `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@test.local`;
    const res = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Pengguna Uji', email, password: PASSWORD, role })
      .expect(201);
    return {
      email,
      accessToken: res.body.accessToken as string,
      refreshCookie: extractRefreshCookie(res),
    };
  }

  describe('GET /api/health', () => {
    it('mengembalikan 200 dengan status ok dan database up', async () => {
      const res = await request(app.getHttpServer()).get('/api/health').expect(200);
      expect(res.body).toEqual({
        status: 'ok',
        timestamp: expect.any(String),
        database: 'up',
      });
    });

    it('tetap melayani GET walau header Sec-Fetch-Site cross-site (bukan state-changing)', async () => {
      await request(app.getHttpServer())
        .get('/api/health')
        .set('Sec-Fetch-Site', 'cross-site')
        .expect(200);
    });
  });

  describe('POST /api/auth/register', () => {
    it('mendaftarkan CUSTOMER: 201, accessToken, user tanpa passwordHash, cookie refresh', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Siti Rahma', email: 'siti@test.local', password: PASSWORD, role: 'CUSTOMER' })
        .expect(201);

      expect(res.body.accessToken).toEqual(expect.any(String));
      expect(res.body.user).toEqual({
        id: expect.any(String),
        email: 'siti@test.local',
        name: 'Siti Rahma',
        role: 'CUSTOMER',
        createdAt: expect.any(String),
      });
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(res.body.passwordHash).toBeUndefined();

      const setCookies = res.headers['set-cookie'] as unknown as string[];
      expect(setCookies.some((cookie) => cookie.startsWith('refresh_token='))).toBe(true);
      expect(setCookies.some((cookie) => /HttpOnly/i.test(cookie))).toBe(true);
      expect(setCookies.some((cookie) => /Path=\/api\/auth/i.test(cookie))).toBe(true);
      expect(setCookies.some((cookie) => /SameSite=Lax/i.test(cookie))).toBe(true);
      expect(setCookies.some((cookie) => /Max-Age=604800/i.test(cookie))).toBe(true);
      expect(setCookies.every((cookie) => !/Domain=/i.test(cookie))).toBe(true);
      expect(setCookies.every((cookie) => !/;\s*Secure/i.test(cookie))).toBe(true);
    });

    it('mendaftarkan SELLER: 201 dengan role SELLER', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Budi Santoso', email: 'budi@test.local', password: PASSWORD, role: 'SELLER' })
        .expect(201);
      expect(res.body.user.role).toBe('SELLER');
    });

    it('menormalkan email ke huruf kecil (trim + lowercase)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Uji Email', email: '  MIXED.Case@Test.LOCAL ', password: PASSWORD, role: 'CUSTOMER' })
        .expect(201);
      expect(res.body.user.email).toBe('mixed.case@test.local');
    });

    it('menolak email duplikat dengan 409', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Pertama', email: 'dupe@test.local', password: PASSWORD, role: 'CUSTOMER' })
        .expect(201);
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Kedua', email: 'dupe@test.local', password: PASSWORD, role: 'CUSTOMER' })
        .expect(409);
      expect(res.body).toEqual({
        statusCode: 409,
        message: expect.any(String),
        error: 'Conflict',
        path: '/api/auth/register',
        timestamp: expect.any(String),
      });
    });

    it('menolak email duplikat walau beda kapitalisasi dengan 409', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Pertama', email: 'case@test.local', password: PASSWORD, role: 'CUSTOMER' })
        .expect(201);
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ name: 'Kedua', email: 'CASE@TEST.LOCAL', password: PASSWORD, role: 'CUSTOMER' })
        .expect(409);
      expect(res.body.statusCode).toBe(409);
    });

    it.each([
      ['tanpa name', { email: 'a@test.local', password: PASSWORD, role: 'CUSTOMER' }],
      ['tanpa email', { name: 'A', password: PASSWORD, role: 'CUSTOMER' }],
      ['tanpa password', { name: 'A', email: 'a@test.local', role: 'CUSTOMER' }],
      ['tanpa role', { name: 'A', email: 'a@test.local', password: PASSWORD }],
      ['email tidak valid', { name: 'A', email: 'bukan-email', password: PASSWORD, role: 'CUSTOMER' }],
      ['password tanpa huruf besar', { name: 'A', email: 'a@test.local', password: 'password123', role: 'CUSTOMER' }],
      ['password tanpa angka', { name: 'A', email: 'a@test.local', password: 'PasswordSatu', role: 'CUSTOMER' }],
      ['password terlalu pendek', { name: 'A', email: 'a@test.local', password: 'Ab1', role: 'CUSTOMER' }],
      ['name terlalu pendek', { name: 'A', email: 'a@test.local', password: PASSWORD, role: 'CUSTOMER' }],
      ['role tidak dikenal', { name: 'A', email: 'a@test.local', password: PASSWORD, role: 'ADMIN' }],
      ['properti asing ditolak', { name: 'A', email: 'a@test.local', password: PASSWORD, role: 'CUSTOMER', hacker: true }],
    ])('menolak payload %s dengan 400', async (_label, payload) => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register')
        .send(payload)
        .expect(400);
      expect(res.body).toEqual({
        statusCode: 400,
        message: expect.any(Array),
        error: 'Bad Request',
        path: '/api/auth/register',
        timestamp: expect.any(String),
      });
    });
  });

  describe('POST /api/auth/login', () => {
    it('mengembalikan 200 + accessToken + cookie refresh untuk kredensial benar', async () => {
      const { email } = await registerUser('CUSTOMER');
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email, password: PASSWORD })
        .expect(200);

      expect(res.body.accessToken).toEqual(expect.any(String));
      expect(res.body.user.email).toBe(email);
      expect(res.body.user.passwordHash).toBeUndefined();
      expect(extractRefreshCookie(res)).toMatch(/^refresh_token=.+$/);
    });

    it('menolak password salah dengan 401 dan pesan generik', async () => {
      const { email } = await registerUser('CUSTOMER');
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email, password: 'Salah1234' })
        .expect(401);
      expect(res.body.message).toBe('Email atau kata sandi salah');
    });

    it('menolak email tidak terdaftar dengan 401 dan pesan sama (tanpa membocorkan keberadaan akun)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'tidak-ada@test.local', password: PASSWORD })
        .expect(401);
      expect(res.body.message).toBe('Email atau kata sandi salah');
    });

    it('menolak payload tidak valid dengan 400', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: 'bukan-email' })
        .expect(400);
      expect(res.body.statusCode).toBe(400);
    });
  });

  describe('GET /api/auth/me', () => {
    it('mengembalikan 200 user publik tanpa passwordHash untuk token valid', async () => {
      const { email, accessToken } = await registerUser('SELLER');
      const res = await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);
      expect(res.body).toEqual({
        id: expect.any(String),
        email,
        name: 'Pengguna Uji',
        role: 'SELLER',
        createdAt: expect.any(String),
      });
      expect(res.body.passwordHash).toBeUndefined();
    });

    it('menolak tanpa token dengan 401', async () => {
      const res = await request(app.getHttpServer()).get('/api/auth/me').expect(401);
      expect(res.body.statusCode).toBe(401);
      expect(res.body.error).toBe('Unauthorized');
    });

    it('menolak token rusak dengan 401', async () => {
      await request(app.getHttpServer())
        .get('/api/auth/me')
        .set('Authorization', 'Bearer token-palsu')
        .expect(401);
    });
  });

  describe('POST /api/auth/refresh', () => {
    it('merotasi token: cookie lama dicabut, cookie baru diterbitkan dalam familyId sama', async () => {
      const { email, refreshCookie } = await registerUser('CUSTOMER');
      const oldToken = refreshCookie.split('=')[1];

      const res = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', refreshCookie)
        .expect(200);

      const newCookie = extractRefreshCookie(res);
      const newToken = newCookie.split('=')[1];
      expect(newToken).not.toBe(oldToken);
      expect(res.body.accessToken).toEqual(expect.any(String));
      expect(res.body.user.email).toBe(email);

      const user = await prisma.user.findUnique({ where: { email } });
      const records = await prisma.refreshToken.findMany({ where: { userId: user!.id } });
      expect(records).toHaveLength(2);
      expect(records[0].familyId).toBe(records[1].familyId);
      const oldRecord = records.find((record) => record.tokenHash === sha256(oldToken));
      const newRecord = records.find((record) => record.tokenHash === sha256(newToken));
      expect(oldRecord!.revokedAt).not.toBeNull();
      expect(newRecord!.revokedAt).toBeNull();
    });

    it('mendeteksi reuse: token lama dipakai ulang → 401 dan seluruh family dicabut', async () => {
      const { email, refreshCookie } = await registerUser('CUSTOMER');
      const res1 = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', refreshCookie)
        .expect(200);
      const newCookie = extractRefreshCookie(res1);

      const reuse = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', refreshCookie)
        .expect(401);
      expect(reuse.body.message).toBe('Sesi telah dicabut');
      expect((reuse.headers['set-cookie'] as unknown as string[]).some((c) => c.startsWith('refresh_token=;'))).toBe(true);

      const afterReuse = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', newCookie)
        .expect(401);

      const user = await prisma.user.findUnique({ where: { email } });
      const records = await prisma.refreshToken.findMany({ where: { userId: user!.id } });
      expect(records.length).toBeGreaterThanOrEqual(2);
      expect(records.every((record) => record.revokedAt !== null)).toBe(true);
      expect(afterReuse.body.statusCode).toBe(401);
    });

    it('menolak token kedaluwarsa dengan 401', async () => {
      const { email } = await registerUser('CUSTOMER');
      const user = await prisma.user.findUnique({ where: { email } });
      const expiredToken = 'expired-token-value';
      await prisma.refreshToken.create({
        data: {
          userId: user!.id,
          familyId: randomUUID(),
          tokenHash: sha256(expiredToken),
          expiresAt: new Date(Date.now() - 1000),
        },
      });
      const res = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', `refresh_token=${expiredToken}`)
        .expect(401);
      expect(res.body.message).toBe('Sesi telah berakhir');
    });

    it('menolak tanpa cookie dengan 401', async () => {
      await request(app.getHttpServer()).post('/api/auth/refresh').expect(401);
    });

    it('menolak cookie asal-asalan dengan 401', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', 'refresh_token=sembarang')
        .expect(401);
    });
  });

  describe('POST /api/auth/logout', () => {
    it('mencabut sesi, menghapus cookie, dan refresh berikutnya gagal 401', async () => {
      const { refreshCookie } = await registerUser('CUSTOMER');

      const res = await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Cookie', refreshCookie)
        .expect(200);
      expect(res.body).toEqual({ message: 'Berhasil keluar' });

      const setCookies = res.headers['set-cookie'] as unknown as string[];
      expect(setCookies.some((cookie) => cookie.startsWith('refresh_token=;'))).toBe(true);

      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', refreshCookie)
        .expect(401);
    });

    it('tetap mengembalikan 200 walau tanpa cookie', async () => {
      await request(app.getHttpServer()).post('/api/auth/logout').expect(200);
    });
  });

  describe('RBAC (@Roles)', () => {
    it('seller-check: 200 untuk SELLER, 403 untuk CUSTOMER, 401 tanpa token', async () => {
      const seller = await registerUser('SELLER');
      const customer = await registerUser('CUSTOMER');

      const ok = await request(app.getHttpServer())
        .get('/api/auth/seller-check')
        .set('Authorization', `Bearer ${seller.accessToken}`)
        .expect(200);
      expect(ok.body).toEqual({ ok: true, role: 'SELLER', userId: seller.accessToken ? expect.any(String) : expect.any(String) });

      const forbidden = await request(app.getHttpServer())
        .get('/api/auth/seller-check')
        .set('Authorization', `Bearer ${customer.accessToken}`)
        .expect(403);
      expect(forbidden.body.statusCode).toBe(403);

      await request(app.getHttpServer()).get('/api/auth/seller-check').expect(401);
    });

    it('customer-check: 200 untuk CUSTOMER, 403 untuk SELLER, 401 tanpa token', async () => {
      const customer = await registerUser('CUSTOMER');
      const seller = await registerUser('SELLER');

      const ok = await request(app.getHttpServer())
        .get('/api/auth/customer-check')
        .set('Authorization', `Bearer ${customer.accessToken}`)
        .expect(200);
      expect(ok.body).toEqual({ ok: true, role: 'CUSTOMER', userId: expect.any(String) });

      const forbidden = await request(app.getHttpServer())
        .get('/api/auth/customer-check')
        .set('Authorization', `Bearer ${seller.accessToken}`)
        .expect(403);
      expect(forbidden.body.statusCode).toBe(403);

      await request(app.getHttpServer()).get('/api/auth/customer-check').expect(401);
    });
  });

  describe('Proteksi CSRF', () => {
    it('menolak refresh dengan Sec-Fetch-Site: cross-site (403)', async () => {
      const { refreshCookie } = await registerUser('CUSTOMER');
      const res = await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', refreshCookie)
        .set('Sec-Fetch-Site', 'cross-site')
        .expect(403);
      expect(res.body.statusCode).toBe(403);
      expect(res.body.error).toBe('Forbidden');
    });

    it('menolak logout dengan Origin di luar allowlist (403)', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/logout')
        .set('Origin', 'http://evil.example')
        .expect(403);
      expect(res.body.statusCode).toBe(403);
    });

    it('mengizinkan Origin tepercaya dan melanjutkan ke handler', async () => {
      const { refreshCookie } = await registerUser('CUSTOMER');
      await request(app.getHttpServer())
        .post('/api/auth/refresh')
        .set('Cookie', refreshCookie)
        .set('Origin', 'http://localhost:3001')
        .expect(200);
    });
  });
});
