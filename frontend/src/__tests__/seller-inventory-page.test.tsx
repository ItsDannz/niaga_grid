

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import SellerInventoryPage from '@/pages/seller/inventory';

jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/seller/inventory',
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

const product = {
  id: 'p1',
  name: 'Headphone Bluetooth',
  sku: 'ELK-HEAD-01',
  stock: 7,
  isActive: true,
  soldCount: 3,
  lowStock: true,
  outOfStock: false,
  thumbnail: null,
  updatedAt: '2026-12-09T08:00:00.000Z',
};

function routes(data: unknown[]) {
  return {
    '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: seller } }),
    '/api/seller/inventory?filter=all&page=1&limit=10': () => ({
      status: 200,
      body: {
        data,
        meta: { total: data.length, page: 1, limit: 10, totalPages: data.length > 0 ? 1 : 0 },
      },
    }),
  };
}

describe('SellerInventoryPage', () => {
  it('menampilkan tabel inventaris, indikator stok, dan pagination', async () => {
    installFetchMock(routes([product]));

    renderWithProviders(<SellerInventoryPage />);

    expect(await screen.findByText('Headphone Bluetooth')).toBeInTheDocument();
    expect(screen.getByText('ELK-HEAD-01')).toBeInTheDocument();
    expect(screen.getByText('7')).toBeInTheDocument();
    expect(screen.getByText('Stok menipis')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Ubah stok Headphone Bluetooth' })).toBeInTheDocument();
    expect(screen.getByText('Menampilkan 1–1 dari 1 produk')).toBeInTheDocument();
  });

  it('menampilkan empty state saat belum ada produk', async () => {
    installFetchMock(routes([]));

    renderWithProviders(<SellerInventoryPage />);

    expect(await screen.findByRole('heading', { name: 'Belum ada produk' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Tambah Produk' })).toHaveAttribute('href', '/seller/products/new');
  });

  it('mengubah filter stok memicu request filter low', async () => {
    const calls = installFetchMock({
      ...routes([product]),
      '/api/seller/inventory?filter=low&page=1&limit=10': () => ({
        status: 200,
        body: {
          data: [product],
          meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
        },
      }),
    });

    renderWithProviders(<SellerInventoryPage />);
    await screen.findByText('Headphone Bluetooth');

    await userEvent.selectOptions(screen.getByLabelText('Filter Stok'), 'low');

    await waitFor(() =>
      expect(calls.map((call) => call.url)).toContain('/api/seller/inventory?filter=low&page=1&limit=10'),
    );
  });
});
