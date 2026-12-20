import { REFRESH_COOKIE_CLEAR_OPTIONS, REFRESH_COOKIE_NAME, REFRESH_COOKIE_OPTIONS } from './cookies.js';

describe('konstanta cookie refresh_token', () => {
  it('menetapkan atribut keamanan sesuai kontrak', () => {
    expect(REFRESH_COOKIE_NAME).toBe('refresh_token');
    expect(REFRESH_COOKIE_OPTIONS.httpOnly).toBe(true);
    expect(REFRESH_COOKIE_OPTIONS.sameSite).toBe('lax');
    expect(REFRESH_COOKIE_OPTIONS.path).toBe('/api/auth');
    expect(REFRESH_COOKIE_OPTIONS.maxAge).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it('secure false di luar production', () => {
    expect(REFRESH_COOKIE_OPTIONS.secure).toBe(false);
  });

  it('tidak menetapkan atribut domain', () => {
    expect(REFRESH_COOKIE_OPTIONS).not.toHaveProperty('domain');
  });

  it('opsi clear cookie memakai path yang sama tanpa maxAge', () => {
    expect(REFRESH_COOKIE_CLEAR_OPTIONS.path).toBe('/api/auth');
    expect(REFRESH_COOKIE_CLEAR_OPTIONS).not.toHaveProperty('maxAge');
  });
});
