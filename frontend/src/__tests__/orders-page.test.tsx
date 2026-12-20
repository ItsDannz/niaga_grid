

import { screen } from '@testing-library/react';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import OrdersPage from '@/pages/orders';

jest.mock('next/router', () => ({
  useRouter: () => ({ pathname: '/orders', query: {}, isReady: true, push: jest.fn(), replace: jest.fn() }),
}));

const customer = { id: 'u1', email: 'budi@contoh.com', name: 'Budi', role: 'CUSTOMER', createdAt: '2026-12-06T08:00:00.000Z' };

const order = {
  id: 'o1',
  orderNumber: 'ORD-20261209-3FA9X1',
  status: 'PENDING',
  subtotal: 380000,
  total: 380000,
  totalItems: 3,
  createdAt: '2026-12-09T08:00:00.000Z',
  updatedAt: '2026-12-09T08:00:00.000Z',
};

function routes(data: unknown[]) {
  return {
    '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: customer } }),
    '/api/orders?page=1&limit=10': () => ({
      status: 200,
      body: { data, meta: { total: data.length, page: 1, limit: 10, totalPages: data.length > 0 ? 1 : 0 } },
    }),
  };
}

describe('OrdersPage', () => {
  it('menampilkan riwayat pesanan dan pagination', async () => {
    installFetchMock(routes([order]));

    renderWithProviders(<OrdersPage />);

    expect(await screen.findByRole('link', { name: /ORD-20261209-3FA9X1/ })).toHaveAttribute('href', '/orders/o1');
    expect(screen.getByText('Menampilkan 1–1 dari 1 pesanan')).toBeInTheDocument();
  });

  it('menampilkan empty state saat belum ada pesanan', async () => {
    installFetchMock(routes([]));

    renderWithProviders(<OrdersPage />);

    expect(await screen.findByRole('heading', { name: 'Belum ada pesanan' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Jelajahi Katalog' })).toHaveAttribute('href', '/catalog');
  });
});
