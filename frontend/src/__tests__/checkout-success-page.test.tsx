

import { screen } from '@testing-library/react';
import { renderWithProviders } from '@/test/render';
import CheckoutSuccessPage from '@/pages/checkout/success';
import { installFetchMock } from '@/test/fetch-mock';

jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/checkout/success',
    query: { orderNumber: 'ORD-20261209-3FA9X1', orderId: 'o1' },
    isReady: true,
    push: jest.fn(),
    replace: jest.fn(),
  }),
}));

const customer = { id: 'u1', email: 'budi@contoh.com', name: 'Budi', role: 'CUSTOMER', createdAt: '2026-12-06T08:00:00.000Z' };

describe('CheckoutSuccessPage', () => {
  it('menampilkan pesan sukses, nomor pesanan, dan tautan detail', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: customer } }) });

    renderWithProviders(<CheckoutSuccessPage />);

    expect(await screen.findByText('Pesanan berhasil dibuat!')).toBeInTheDocument();
    expect(screen.getByText('ORD-20261209-3FA9X1')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Lihat Pesanan' })).toHaveAttribute('href', '/orders/o1');
    expect(screen.getByRole('button', { name: 'Salin' })).toBeEnabled();
  });
});
