

import { screen } from '@testing-library/react';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import { Navbar } from './Navbar';

jest.mock('next/router', () => ({ useRouter: () => ({ pathname: '/catalog', replace: jest.fn() }) }));

const customer = { id: 'u1', email: 'budi@contoh.com', name: 'Budi', role: 'CUSTOMER', createdAt: '2026-12-06T08:00:00.000Z' };

describe('Navbar untuk CUSTOMER', () => {
  it('menampilkan tautan Keranjang dan Pesanan tanpa tautan penjual', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: customer } }) });

    renderWithProviders(<Navbar />);

    expect(await screen.findByRole('link', { name: 'Keranjang' })).toHaveAttribute('href', '/cart');
    expect(screen.getByRole('link', { name: 'Pesanan' })).toHaveAttribute('href', '/orders');
    expect(screen.getByText('CUSTOMER')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ruang Penjual' })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ruang Pelanggan' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Keluar' })).not.toBeInTheDocument();
  });
});
