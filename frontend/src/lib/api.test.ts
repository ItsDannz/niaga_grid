import { ApiError, apiFetch, setAccessToken, setSessionExpiredHandler } from '@/lib/api';
import { countCalls, installFetchMock } from '@/test/fetch-mock';

const user = {
  id: 'u1',
  email: 'seller@example.com',
  name: 'Budi Santoso',
  role: 'SELLER',
  createdAt: '2026-12-06T08:00:00.000Z',
};

function bearerOf(init: RequestInit): string | undefined {
  return (init.headers as Record<string, string>).Authorization;
}

beforeEach(() => {
  setAccessToken(null);
  setSessionExpiredHandler(null);
});

describe('apiFetch', () => {
  it('mengirim cookie (credentials include) dan mengembalikan body JSON saat sukses', async () => {
    const calls = installFetchMock({
      '/api/auth/me': (init) => (bearerOf(init) === 'Bearer tok-1' ? { status: 200, body: user } : { status: 500 }),
    });
    setAccessToken('tok-1');

    await expect(apiFetch('/auth/me')).resolves.toEqual(user);
    expect(calls[0].init.credentials).toBe('include');
  });

  it('mengubah respons error menjadi ApiError dengan statusCode dan rawErrors', async () => {
    installFetchMock({
      '/api/auth/login': () => ({
        status: 400,
        body: { statusCode: 400, message: ['email must be an email', 'password should not be empty'] },
      }),
    });

    const error = await apiFetch('/auth/login', { method: 'POST', body: '{}' }).catch((e: unknown) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({
      statusCode: 400,
      message: 'email must be an email',
      rawErrors: ['email must be an email', 'password should not be empty'],
    });
  });

  it('refresh sekali lalu mengulang request asli saat menerima 401', async () => {
    const calls = installFetchMock({
      '/api/auth/me': (init) => (bearerOf(init) === 'Bearer fresh' ? { status: 200, body: user } : { status: 401 }),
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 'fresh', user } }),
    });
    setAccessToken('expired');

    await expect(apiFetch('/auth/me')).resolves.toEqual(user);
    expect(countCalls(calls, '/api/auth/refresh')).toBe(1);
    expect(countCalls(calls, '/api/auth/me')).toBe(2);
  });

  it('single-flight: beberapa request 401 bersamaan hanya memicu satu panggilan refresh', async () => {
    const calls = installFetchMock({
      '/api/auth/me': (init) => (bearerOf(init) === 'Bearer fresh' ? { status: 200, body: user } : { status: 401 }),
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 'fresh', user } }),
    });

    const results = await Promise.all([apiFetch('/auth/me'), apiFetch('/auth/me'), apiFetch('/auth/me')]);

    expect(results).toEqual([user, user, user]);
    expect(countCalls(calls, '/api/auth/refresh')).toBe(1);
  });

  it('endpoint auth tidak pernah memicu refresh sehingga tidak ada loop', async () => {
    const calls = installFetchMock({
      '/api/auth/login': () => ({ status: 401, body: { message: 'Email atau kata sandi salah' } }),
    });
    const onExpired = jest.fn();
    setSessionExpiredHandler(onExpired);

    await expect(apiFetch('/auth/login', { method: 'POST', body: '{}' })).rejects.toMatchObject({ statusCode: 401 });
    expect(calls).toHaveLength(1);
    expect(onExpired).not.toHaveBeenCalled();
  });

  it('jika refresh ditolak: memanggil handler sesi berakhir dan melempar 401', async () => {
    installFetchMock({
      '/api/auth/me': () => ({ status: 401 }),
      '/api/auth/refresh': () => ({ status: 401 }),
    });
    const onExpired = jest.fn();
    setSessionExpiredHandler(onExpired);

    await expect(apiFetch('/auth/me')).rejects.toMatchObject({ statusCode: 401 });
    expect(onExpired).toHaveBeenCalledTimes(1);
  });
});
