

import { screen } from '@testing-library/react';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import SellerOrdersPage from '@/pages/seller/orders';

jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/seller/orders',
    query: {},
    isReady: true,
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

const seller = {
  id: 's1',
  email: 'seller@contoh.com',
  name: 'Budi Seller',
  role: 'SELLER',
  createdAt: '2026-12-06T08:00:00.000Z',
};

const order = {
  id: 'o1',
  orderNumber: 'ORD-20261209-3FA9X1',
  status: 'PENDING',
  totalItems: 3,
  totalAmount: 380000,
  createdAt: '2026-12-09T08:00:00.000Z',
  updatedAt: '2026-12-09T08:00:00.000Z',
};

function routes(data: unknown[]) {
  return {
    '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: seller } }),
    '/api/seller/orders?page=1&limit=10': () => ({
      status: 200,
      body: {
        data,
        meta: { total: data.length, page: 1, limit: 10, totalPages: data.length > 0 ? 1 : 0 },
      },
    }),
  };
}

describe('SellerOrdersPage', () => {
  it('menampilkan pesanan masuk dan pagination', async () => {
    installFetchMock(routes([order]));

    renderWithProviders(<SellerOrdersPage />);

    expect(await screen.findByRole('link', { name: /ORD-20261209-3FA9X1/ })).toHaveAttribute(
      'href',
      '/seller/orders/o1',
    );
    expect(screen.getByText('3 item')).toBeInTheDocument();
    expect(screen.getByText('Menampilkan 1–1 dari 1 pesanan')).toBeInTheDocument();
  });

  it('menampilkan empty state saat belum ada pesanan masuk', async () => {
    installFetchMock(routes([]));

    renderWithProviders(<SellerOrdersPage />);

    expect(await screen.findByRole('heading', { name: 'Belum ada pesanan masuk' })).toBeInTheDocument();
    expect(
      screen.getByText('Belum ada pesanan masuk. Bagikan katalog Anda untuk mulai berjualan.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lihat Katalog' })).toHaveAttribute('href', '/catalog');
  });
});
