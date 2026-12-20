import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';

describe('API (e2e) — Milestone 6: Hardening keamanan', () => {
  let app: INestApplication;
  const server = () => request(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();

    app.get(ConfigService).set('LOGIN_RATE_LIMIT_MAX', 3);
    app.get(ConfigService).set('LOGIN_RATE_LIMIT_WINDOW_SECONDS', 900);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('CORS', () => {
    it('mengizinkan origin tepercaya dengan credentials', async () => {
      const res = await server()
        .get('/api/health')
        .set('Origin', 'http://localhost:3001')
        .expect(200);
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:3001');
      expect(res.headers['access-control-allow-credentials']).toBe('true');
    });

    it('tidak mengirim header CORS untuk origin tidak tepercaya (tanpa wildcard)', async () => {
      const res = await server()
        .get('/api/health')
        .set('Origin', 'http://evil.example')
        .expect(200);
      expect(res.headers['access-control-allow-origin']).toBeUndefined();
    });
  });

  describe('Helmet', () => {
    it('menyertakan nosniff dan X-Frame-Options pada semua respons', async () => {
      const res = await server().get('/api/health').expect(200);
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBeDefined();
    });
  });

  describe('CSRF', () => {
    it('menolak POST state-changing lintas situs dengan 403', async () => {
      const res = await server()
        .post('/api/auth/login')
        .set('Sec-Fetch-Site', 'cross-site')
        .send({ email: 'csrf@test.local', password: 'Password123' })
        .expect(403);
      expect(res.body.statusCode).toBe(403);
      expect(res.body.error).toBe('Forbidden');
    });
  });

  describe('Rate limit login', () => {
    it('mengizinkan percobaan di bawah batas lalu 429 + Retry-After saat melewati batas', async () => {
      const email = `ratelimit-${randomUUID()}@test.local`;

      for (let attempt = 0; attempt < 3; attempt += 1) {
        await server()
          .post('/api/auth/login')
          .send({ email, password: 'Password123' })
          .expect(401);
      }

      const res = await server()
        .post('/api/auth/login')
        .send({ email, password: 'Password123' })
        .expect(429);

      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
      expect(res.body).toEqual({
        statusCode: 429,
        message: 'Terlalu banyak percobaan login. Coba lagi nanti.',
        error: 'Too Many Requests',
        path: '/api/auth/login',
        timestamp: expect.any(String),
      });
      expect(JSON.stringify(res.body)).not.toContain('stack');
    });

    it('juga membatasi endpoint register', async () => {
      const email = `ratelimit-register-${randomUUID()}@test.local`;

      for (let attempt = 0; attempt < 3; attempt += 1) {
        await server()
          .post('/api/auth/register')
          .send({ email, password: 'Password123' })
          .expect(400);
      }

      const res = await server()
        .post('/api/auth/register')
        .send({ email, password: 'Password123' })
        .expect(429);
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
      expect(res.body.error).toBe('Too Many Requests');
    });

    it('kunci per email: email berbeda tidak saling memblokir', async () => {
      const blocked = `blocked-${randomUUID()}@test.local`;
      for (let attempt = 0; attempt < 3; attempt += 1) {
        await server().post('/api/auth/login').send({ email: blocked, password: 'Password123' });
      }
      await server().post('/api/auth/login').send({ email: blocked, password: 'Password123' }).expect(429);

      await server()
        .post('/api/auth/login')
        .send({ email: `lain-${randomUUID()}@test.local`, password: 'Password123' })
        .expect(401);
    });
  });
});
