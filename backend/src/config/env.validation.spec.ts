import { Environment, validateEnv } from './env.validation.js';

describe('validateEnv', () => {
  const valid = {
    NODE_ENV: 'development',
    PORT: '3000',
    DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5432/ecommerce_dev?schema=public',
    TEST_DATABASE_URL: 'postgresql://postgres:postgres@127.0.0.1:5432/ecommerce_test?schema=public',
    JWT_ACCESS_SECRET: 'dev_jwt_access_secret_minimum_32_characters_long',
    JWT_ACCESS_EXPIRES_IN: '15m',
    REFRESH_TOKEN_TTL_DAYS: '7',
    CORS_ORIGIN: 'http://localhost:3001',
  };

  it('lolos untuk konfigurasi lengkap dan mengonversi tipe numerik', () => {
    const result = validateEnv(valid);
    expect(result.PORT).toBe(3000);
    expect(result.REFRESH_TOKEN_TTL_DAYS).toBe(7);
    expect(result.NODE_ENV).toBe(Environment.Development);
  });

  it('menerapkan nilai default untuk field opsional', () => {
    const { PORT, JWT_ACCESS_EXPIRES_IN, REFRESH_TOKEN_TTL_DAYS, CORS_ORIGIN, NODE_ENV, ...rest } = valid;
    const result = validateEnv(rest);
    expect(result.PORT).toBe(3000);
    expect(result.JWT_ACCESS_EXPIRES_IN).toBe('15m');
    expect(result.REFRESH_TOKEN_TTL_DAYS).toBe(7);
    expect(result.CORS_ORIGIN).toBe('http://localhost:3001');
    expect(result.NODE_ENV).toBe(Environment.Development);
    expect(result.LOGIN_RATE_LIMIT_MAX).toBe(10);
    expect(result.LOGIN_RATE_LIMIT_WINDOW_SECONDS).toBe(900);
  });

  it('mengonversi LOGIN_RATE_LIMIT_* numerik dan menolak nilai di luar rentang', () => {
    const result = validateEnv({
      ...valid,
      LOGIN_RATE_LIMIT_MAX: '5',
      LOGIN_RATE_LIMIT_WINDOW_SECONDS: '60',
    });
    expect(result.LOGIN_RATE_LIMIT_MAX).toBe(5);
    expect(result.LOGIN_RATE_LIMIT_WINDOW_SECONDS).toBe(60);

    expect(() => validateEnv({ ...valid, LOGIN_RATE_LIMIT_MAX: '0' })).toThrow(
      /LOGIN_RATE_LIMIT_MAX/,
    );
    expect(() => validateEnv({ ...valid, LOGIN_RATE_LIMIT_MAX: '1001' })).toThrow(
      /LOGIN_RATE_LIMIT_MAX/,
    );
    expect(() => validateEnv({ ...valid, LOGIN_RATE_LIMIT_WINDOW_SECONDS: '0' })).toThrow(
      /LOGIN_RATE_LIMIT_WINDOW_SECONDS/,
    );
    expect(() => validateEnv({ ...valid, LOGIN_RATE_LIMIT_WINDOW_SECONDS: '86401' })).toThrow(
      /LOGIN_RATE_LIMIT_WINDOW_SECONDS/,
    );
  });

  it('gagal untuk JWT_ACCESS_SECRET kurang dari 32 karakter', () => {
    expect(() => validateEnv({ ...valid, JWT_ACCESS_SECRET: 'pendek' })).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('gagal untuk PORT di luar rentang', () => {
    expect(() => validateEnv({ ...valid, PORT: '99999' })).toThrow(/PORT/);
  });

  it('gagal untuk NODE_ENV yang tidak dikenal', () => {
    expect(() => validateEnv({ ...valid, NODE_ENV: 'staging' })).toThrow(/NODE_ENV/);
  });

  it('gagal bila DATABASE_URL kosong', () => {
    expect(() => validateEnv({ ...valid, DATABASE_URL: '' })).toThrow(/DATABASE_URL/);
  });
});
