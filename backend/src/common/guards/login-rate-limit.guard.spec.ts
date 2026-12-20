import { ExecutionContext, HttpException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request, Response } from 'express';
import { LoginRateLimitGuard } from './login-rate-limit.guard.js';

describe('LoginRateLimitGuard', () => {
  const config = { get: jest.fn() };
  const response = { setHeader: jest.fn() };
  let guard: LoginRateLimitGuard;

  function context(body: Record<string, unknown>, ip = '127.0.0.1'): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ body, ip }) as Request,
        getResponse: () => response as unknown as Response,
      }),
    } as unknown as ExecutionContext;
  }

  beforeEach(() => {
    jest.spyOn(Date, 'now').mockReturnValue(1_000_000);
    response.setHeader.mockClear();
    config.get.mockImplementation((key: string, fallback: number) => {
      if (key === 'LOGIN_RATE_LIMIT_MAX') return 3;
      if (key === 'LOGIN_RATE_LIMIT_WINDOW_SECONDS') return 900;
      return fallback;
    });
    guard = new LoginRateLimitGuard(config as unknown as ConfigService);
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('mengizinkan request sampai batas lalu menolak dengan 429 + Retry-After', () => {
    const ctx = context({ email: 'a@test.local' });
    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);

    let error: unknown;
    try {
      guard.canActivate(ctx);
    } catch (caught) {
      error = caught;
    }
    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getStatus()).toBe(429);
    expect((error as HttpException).getResponse()).toEqual({
      statusCode: 429,
      message: 'Terlalu banyak percobaan login. Coba lagi nanti.',
      error: 'Too Many Requests',
    });
    expect(response.setHeader).toHaveBeenCalledWith('Retry-After', '900');
  });

  it('mereset hitungan setelah jendela waktu lewat', () => {
    const ctx = context({ email: 'reset@test.local' });
    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);

    (Date.now as jest.Mock).mockReturnValue(1_000_000 + 900_000);
    expect(guard.canActivate(ctx)).toBe(true);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('menormalkan email sehingga beda kapitalisasi berbagi kunci yang sama', () => {
    expect(guard.canActivate(context({ email: 'Case@Test.Local' }))).toBe(true);
    expect(guard.canActivate(context({ email: 'case@test.local' }))).toBe(true);
    expect(guard.canActivate(context({ email: '  CASE@TEST.LOCAL ' }))).toBe(true);
    expect(() => guard.canActivate(context({ email: 'case@test.local' }))).toThrow(HttpException);
  });

  it('memisahkan hitungan antar email/IP', () => {
    expect(guard.canActivate(context({ email: 'satu@test.local' }))).toBe(true);
    expect(guard.canActivate(context({ email: 'satu@test.local' }))).toBe(true);
    expect(guard.canActivate(context({ email: 'satu@test.local' }))).toBe(true);
    expect(guard.canActivate(context({ email: 'dua@test.local' }))).toBe(true);
    expect(guard.canActivate(context({}, '10.0.0.7'))).toBe(true);
  });

  it('memakai IP saja bila email tidak tersedia', () => {
    expect(guard.canActivate(context({}, '10.0.0.9'))).toBe(true);
    expect(guard.canActivate(context({}, '10.0.0.9'))).toBe(true);
    expect(guard.canActivate(context({}, '10.0.0.9'))).toBe(true);
    expect(() => guard.canActivate(context({}, '10.0.0.9'))).toThrow(HttpException);
    expect(guard.canActivate(context({}, '10.0.0.10'))).toBe(true);
  });

  it('memakai nilai default bila konfigurasi tidak tersedia', () => {
    config.get.mockImplementation((_key: string, fallback: number) => fallback);
    const ctx = context({ email: 'default@test.local' });
    for (let attempt = 0; attempt < 10; attempt += 1) {
      expect(guard.canActivate(ctx)).toBe(true);
    }
    expect(() => guard.canActivate(ctx)).toThrow(HttpException);
  });
});
