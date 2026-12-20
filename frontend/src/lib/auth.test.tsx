

import { StrictMode } from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from '@/lib/auth';
import { countCalls, installFetchMock } from '@/test/fetch-mock';

const user = {
  id: 'u2',
  email: 'budi@example.com',
  name: 'Budi',
  role: 'CUSTOMER',
  createdAt: '2026-12-06T08:00:00.000Z',
};

function Probe() {
  const { status, user: current, login, logout } = useAuth();
  return (
    <div>
      <p data-testid="state">{`${status}:${current?.name ?? '-'}`}</p>
      <button type="button" onClick={() => void login({ email: user.email, password: 'Secret123' })}>
        login
      </button>
      <button type="button" onClick={() => void logout()}>
        logout
      </button>
    </div>
  );
}

function renderAuth(options: { strict?: boolean } = {}) {
  const tree = (
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>
  );
  return render(options.strict ? <StrictMode>{tree}</StrictMode> : tree);
}

afterEach(() => {
  jest.restoreAllMocks();
});

describe('AuthProvider', () => {
  it('bootstrap refresh memulihkan sesi dan user', async () => {
    const calls = installFetchMock({
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 'tok', user } }),
    });

    renderAuth();

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('authenticated:Budi'));
    expect(countCalls(calls, '/api/auth/refresh')).toBe(1);
  });

  it('tanpa cookie refresh yang valid, status menjadi unauthenticated', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 401 }) });

    renderAuth();

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('unauthenticated:-'));
  });

  it('StrictMode tetap hanya mengirim satu panggilan refresh saat mount', async () => {
    const calls = installFetchMock({ '/api/auth/refresh': () => ({ status: 401 }) });

    renderAuth({ strict: true });

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('unauthenticated:-'));
    expect(countCalls(calls, '/api/auth/refresh')).toBe(1);
  });

  it('kegagalan jaringan saat bootstrap menghasilkan status error', async () => {
    global.fetch = jest.fn(async () => {
      throw new TypeError('Failed to fetch');
    }) as unknown as typeof fetch;

    renderAuth();

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('error:-'));
  });

  it('login menyimpan access token hanya di memori, tanpa Web Storage', async () => {
    const setItem = jest.spyOn(Storage.prototype, 'setItem');
    installFetchMock({
      '/api/auth/refresh': () => ({ status: 401 }),
      '/api/auth/login': () => ({ status: 200, body: { accessToken: 'tok', user } }),
    });
    renderAuth();
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('unauthenticated:-'));

    fireEvent.click(screen.getByRole('button', { name: 'login' }));

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('authenticated:Budi'));
    expect(setItem).not.toHaveBeenCalled();
  });

  it('logout tetap membersihkan sesi lokal meskipun request logout gagal', async () => {
    installFetchMock({
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 'tok', user } }),
      '/api/auth/logout': () => ({ status: 500 }),
    });
    renderAuth();
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('authenticated:Budi'));

    fireEvent.click(screen.getByRole('button', { name: 'logout' }));

    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('unauthenticated:-'));
  });
});
