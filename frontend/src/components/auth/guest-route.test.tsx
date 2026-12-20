

import { screen, waitFor } from '@testing-library/react';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import { GuestRoute } from './guest-route';

const mockReplace = jest.fn();
jest.mock('next/router', () => ({
  useRouter: () => ({ replace: mockReplace, pathname: '/login' }),
}));

const seller = { id: 's1', email: 'seller@contoh.com', name: 'Rina', role: 'SELLER', createdAt: '2026-12-06T08:00:00.000Z' };
const customer = { ...seller, id: 'c1', email: 'budi@contoh.com', name: 'Budi', role: 'CUSTOMER' };

beforeEach(() => mockReplace.mockClear());

describe('GuestRoute (/login dan /register)', () => {
  it('tanpa sesi: menampilkan form publik dan tidak mengalihkan', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 401 }) });

    renderWithProviders(
      <GuestRoute>
        <p>Form masuk</p>
      </GuestRoute>,
    );

    expect(await screen.findByText('Form masuk')).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('sudah masuk sebagai SELLER: diarahkan ke /seller dan form tidak dirender', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: seller } }) });

    renderWithProviders(
      <GuestRoute>
        <p>Form masuk</p>
      </GuestRoute>,
    );

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/seller'));
    expect(screen.queryByText('Form masuk')).not.toBeInTheDocument();
  });

  it('sudah masuk sebagai CUSTOMER: diarahkan ke /customer', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: customer } }) });

    renderWithProviders(
      <GuestRoute>
        <p>Form masuk</p>
      </GuestRoute>,
    );

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/customer'));
  });

  it('bootstrap gagal (bukan 401): menampilkan Coba Lagi dan form tetap tersedia tanpa redirect', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 500 }) });

    renderWithProviders(
      <GuestRoute>
        <p>Form masuk</p>
      </GuestRoute>,
    );

    expect(await screen.findByRole('button', { name: 'Coba Lagi' })).toBeEnabled();
    expect(screen.getByText('Form masuk')).toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
