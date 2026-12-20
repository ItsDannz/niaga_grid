import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { Role } from '../src/generated/prisma/client';
import { PrismaService } from '../src/prisma/prisma.service';

const PASSWORD = 'Password123';
const NEW_PASSWORD = 'NewPassword456';
const server = () => request(app.getHttpServer());

let app: INestApplication;
let prisma: PrismaService;

function extractRefreshCookie(res: request.Response): string {
  const setCookies = res.headers['set-cookie'] as unknown as string[] | undefined;
  const line = setCookies?.find((cookie) => cookie.startsWith('refresh_token='));
  return line?.split(';')[0] ?? '';
}

async function register(role: Role, email?: string) {
  const mail = email ?? `${role.toLowerCase()}-${randomUUID()}@account.test`;
  const res = await server()
    .post('/api/auth/register')
    .send({ name: 'Pengguna Akun', email: mail, password: PASSWORD, role })
    .expect(201);
  return {
    email: mail,
    token: res.body.accessToken as string,
    cookie: extractRefreshCookie(res),
    id: res.body.user.id as string,
  };
}

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = moduleRef.createNestApplication();
  setupApp(app);
  await app.init();
  prisma = app.get(PrismaService);
});

afterAll(async () => {
  await app.close();
});

describe('Profil & pengaturan akun', () => {
  it('PATCH /api/auth/me: wajib login, validasi, ubah nama/email, dan tolak email duplikat', async () => {
    const user = await register(Role.CUSTOMER);
    const other = await register(Role.CUSTOMER);
    const newEmail = `updated-${randomUUID()}@account.test`;

    await server().patch('/api/auth/me').send({ name: 'Tanpa Token', email: newEmail }).expect(401);
    await server()
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ name: 'A', email: 'bukan-email' })
      .expect(400);
    await server()
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ name: 'Nama Baru', email: other.email })
      .expect(409);

    const updated = await server()
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ name: '  Nama Baru  ', email: `  ${newEmail.toUpperCase()}  ` })
      .expect(200);
    expect(updated.body).toMatchObject({ id: user.id, name: 'Nama Baru', email: newEmail });

    const me = await server()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${user.token}`)
      .expect(200);
    expect(me.body).toMatchObject({ name: 'Nama Baru', email: newEmail });
  });

  it('SELLER dapat mengubah nama dan email lalu login memakai email baru', async () => {
    const seller = await register(Role.SELLER);
    const newEmail = `seller-updated-${randomUUID()}@account.test`;

    const updated = await server()
      .patch('/api/auth/me')
      .set('Authorization', `Bearer ${seller.token}`)
      .send({ name: 'Toko Baru', email: newEmail })
      .expect(200);
    expect(updated.body).toMatchObject({ id: seller.id, name: 'Toko Baru', email: newEmail, role: Role.SELLER });

    await server().post('/api/auth/login').send({ email: seller.email, password: PASSWORD }).expect(401);
    await server().post('/api/auth/login').send({ email: newEmail, password: PASSWORD }).expect(200);
  });

  it('PATCH /api/auth/me/password: verifikasi sandi lama, ganti sandi, cabut sesi lain, login sandi baru', async () => {
    const user = await register(Role.SELLER);
    const secondSession = await server()
      .post('/api/auth/login')
      .send({ email: user.email, password: PASSWORD })
      .expect(200);
    const secondCookie = extractRefreshCookie(secondSession);

    await server()
      .patch('/api/auth/me/password')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ currentPassword: 'SalahSekali123', newPassword: NEW_PASSWORD })
      .expect(400);
    await server()
      .patch('/api/auth/me/password')
      .set('Authorization', `Bearer ${user.token}`)
      .send({ currentPassword: PASSWORD, newPassword: 'lemah' })
      .expect(400);

    const changed = await server()
      .patch('/api/auth/me/password')
      .set('Authorization', `Bearer ${user.token}`)
      .set('Cookie', [user.cookie])
      .send({ currentPassword: PASSWORD, newPassword: NEW_PASSWORD })
      .expect(200);
    expect(changed.body.message).toContain('Kata sandi berhasil diperbarui');

    await server().post('/api/auth/refresh').set('Cookie', [secondCookie]).expect(401);
    await server().post('/api/auth/refresh').set('Cookie', [user.cookie]).expect(200);

    await server().post('/api/auth/login').send({ email: user.email, password: PASSWORD }).expect(401);
    await server()
      .post('/api/auth/login')
      .send({ email: user.email, password: NEW_PASSWORD })
      .expect(200);

    const stored = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(stored.passwordHash).not.toContain(NEW_PASSWORD);
  });
});
