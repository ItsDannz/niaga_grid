

import { screen } from '@testing-library/react';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import CartPage from '@/pages/cart';

jest.mock('next/router', () => ({
  useRouter: () => ({ pathname: '/cart', query: {}, isReady: true, push: jest.fn(), replace: jest.fn() }),
}));

const customer = { id: 'u1', email: 'budi@contoh.com', name: 'Budi', role: 'CUSTOMER', createdAt: '2026-12-06T08:00:00.000Z' };

const cart = {
  id: 'c1',
  customerId: 'u1',
  items: [
    {
      id: 'ci1',
      productId: 'p1',
      qty: 2,
      unitPrice: 150000,
      lineTotal: 300000,
      product: {
        id: 'p1',
        slug: 'headphone-bluetooth-pro',
        name: 'Headphone Bluetooth Pro',
        price: 150000,
        stock: 5,
        isActive: true,
        thumbnail: null,
      },
    },
    {
      id: 'ci2',
      productId: 'p2',
      qty: 1,
      unitPrice: 80000,
      lineTotal: 80000,
      product: {
        id: 'p2',
        slug: 'lampu-meja',
        name: 'Lampu Meja',
        price: 80000,
        stock: 3,
        isActive: true,
        thumbnail: null,
      },
    },
  ],
  total: 380000,
  totalItems: 3,
  updatedAt: '2026-12-09T08:00:00.000Z',
};

function routes(cartBody: unknown) {
  return {
    '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: customer } }),
    '/api/cart': () => ({ status: 200, body: cartBody }),
  };
}

describe('CartPage', () => {
  it('menampilkan item, total server, dan tautan checkout', async () => {
    installFetchMock(routes(cart));

    renderWithProviders(<CartPage />);

    expect(await screen.findByRole('heading', { name: 'Keranjang' })).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Headphone Bluetooth Pro' })).toBeInTheDocument();
    expect(screen.getByText('Total (3 item)')).toBeInTheDocument();
    expect(screen.getByText('Rp 380.000')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Checkout' })).toHaveAttribute('href', '/checkout');
  });

  it('menampilkan empty state dengan CTA katalog', async () => {
    installFetchMock(routes({ ...cart, items: [], total: 0, totalItems: 0 }));

    renderWithProviders(<CartPage />);

    expect(await screen.findByRole('heading', { name: 'Keranjang masih kosong' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Jelajahi Katalog' })).toHaveAttribute('href', '/catalog');
  });
});
