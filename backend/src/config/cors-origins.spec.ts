import { resolveTrustedOrigins } from './cors-origins.js';

describe('resolveTrustedOrigins', () => {
  const originalEnv = process.env.CORS_ORIGIN;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.CORS_ORIGIN;
    } else {
      process.env.CORS_ORIGIN = originalEnv;
    }
  });

  it('selalu memuat origin dev bawaan', () => {
    delete process.env.CORS_ORIGIN;
    const origins = resolveTrustedOrigins();
    expect(origins).toEqual(
      expect.arrayContaining([
        'http://localhost:3001',
        'http://127.0.0.1:3001',
        'http://localhost:3000',
        'http://127.0.0.1:3000',
      ]),
    );
  });

  it('menambahkan origin dari CORS_ORIGIN dan membuang duplikat', () => {
    process.env.CORS_ORIGIN = 'http://localhost:3001, https://shop.example.com';
    const origins = resolveTrustedOrigins();
    expect(origins).toContain('https://shop.example.com');
    expect(origins.filter((origin) => origin === 'http://localhost:3001')).toHaveLength(1);
  });

  it('mengabaikan CORS_ORIGIN kosong atau hanya koma', () => {
    process.env.CORS_ORIGIN = ' , ';
    const origins = resolveTrustedOrigins();
    expect(origins).toEqual(expect.arrayContaining(['http://localhost:3001']));
  });
});
