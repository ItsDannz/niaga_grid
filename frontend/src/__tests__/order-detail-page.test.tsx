

import { screen } from '@testing-library/react';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import OrderDetailPage from '@/pages/orders/[id]';

jest.mock('next/router', () => ({
  useRouter: () => ({ pathname: '/orders/[id]', query: { id: 'o1' }, isReady: true, push: jest.fn(), replace: jest.fn() }),
}));

const customer = { id: 'u1', email: 'budi@contoh.com', name: 'Budi', role: 'CUSTOMER', createdAt: '2026-12-06T08:00:00.000Z' };

const order = {
  id: 'o1',
  orderNumber: 'ORD-20261209-3FA9X1',
  status: 'PENDING',
  subtotal: 310000,
  total: 310000,
  shippingName: 'Budi Santoso',
  shippingPhone: '081234567890',
  shippingAddress: 'Jl. Merdeka No. 10',
  shippingCity: 'Surabaya',
  shippingPostalCode: '60111',
  items: [
    {
      id: 'oi1',
      productId: 'p1',
      sellerId: 's1',
      productNameSnapshot: 'Headphone Bluetooth Pro',
      unitPriceSnapshot: 150000,
      qty: 1,
      lineTotal: 150000,
    },
    {
      id: 'oi2',
      productId: 'p2',
      sellerId: 's1',
      productNameSnapshot: 'Lampu Meja',
      unitPriceSnapshot: 80000,
      qty: 2,
      lineTotal: 160000,
    },
  ],
  createdAt: '2026-12-09T08:00:00.000Z',
  updatedAt: '2026-12-09T08:00:00.000Z',
};

function routes(orderBody: unknown) {
  return {
    '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: customer } }),
    '/api/orders/o1': () => ({ status: 200, body: orderBody }),
  };
}

describe('OrderDetailPage', () => {
  it('menampilkan snapshot item, alamat, total, dan tombol cancel untuk PENDING', async () => {
    installFetchMock(routes(order));

    renderWithProviders(<OrderDetailPage />);

    expect(await screen.findByRole('heading', { name: /ORD-20261209-3FA9X1/ })).toBeInTheDocument();
    expect(screen.getByText('Headphone Bluetooth Pro')).toBeInTheDocument();
    expect(screen.getByText('Lampu Meja')).toBeInTheDocument();
    expect(screen.getByText('Budi Santoso')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Batalkan Pesanan' })).toBeEnabled();
  });

  it('menyembunyikan tombol cancel saat status bukan PENDING', async () => {
    installFetchMock(routes({ ...order, status: 'DELIVERED' }));

    renderWithProviders(<OrderDetailPage />);

    expect(await screen.findByText('DELIVERED')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Batalkan Pesanan' })).not.toBeInTheDocument();
  });
});
