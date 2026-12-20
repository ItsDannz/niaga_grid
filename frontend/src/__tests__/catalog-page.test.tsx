

import { screen } from '@testing-library/react';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import CatalogPage from '@/pages/catalog';

jest.mock('next/router', () => ({
  useRouter: () => ({ pathname: '/catalog', query: {}, isReady: true, push: jest.fn(), replace: jest.fn() }),
}));

const category = { id: 'c1', name: 'Elektronik', slug: 'elektronik', createdAt: '2026-12-06T08:00:00.000Z' };

const summary = {
  id: 'p1',
  slug: 'headphone-bluetooth-pro',
  name: 'Headphone Bluetooth Pro',
  price: 899000,
  stock: 25,
  soldCount: 42,
  isActive: true,
  category,
  thumbnail: null,
  createdAt: '2026-12-06T08:00:00.000Z',
  updatedAt: '2026-12-06T08:00:00.000Z',
};

function routes(data: unknown[], total: number) {
  return {
    '/api/auth/refresh': () => ({ status: 401 }),
    '/api/categories': () => ({ status: 200, body: { data: [category] } }),
    '/api/products?sort=newest&page=1&limit=12': () => ({
      status: 200,
      body: { data, meta: { total, page: 1, limit: 12, totalPages: Math.ceil(total / 12) } },
    }),
  };
}

describe('CatalogPage', () => {
  it('menampilkan grid produk dan ringkasan pagination', async () => {
    installFetchMock(routes([summary], 1));

    renderWithProviders(<CatalogPage />);

    expect(await screen.findByRole('link', { name: /Headphone Bluetooth Pro/ })).toHaveAttribute(
      'href',
      '/products/headphone-bluetooth-pro',
    );
    expect(screen.getByText('Menampilkan 1–1 dari 1 produk')).toBeInTheDocument();
  });

  it('menampilkan empty state saat tidak ada produk yang cocok', async () => {
    installFetchMock(routes([], 0));

    renderWithProviders(<CatalogPage />);

    expect(await screen.findByText('Belum ada produk yang cocok. Coba ubah kata kunci atau filter.')).toBeInTheDocument();
  });
});
