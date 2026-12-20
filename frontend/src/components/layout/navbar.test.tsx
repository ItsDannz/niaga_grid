

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { countCalls, installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import { Navbar } from './Navbar';

jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));
jest.mock('next/router', () => ({ useRouter: () => ({ pathname: '/seller', replace: jest.fn() }) }));

const rina = { id: 's1', email: 'seller@contoh.com', name: 'Rina Amelia', role: 'SELLER', createdAt: '2026-12-06T08:00:00.000Z' };

afterEach(() => jest.clearAllMocks());

describe('Navbar', () => {
  it('tanpa sesi: menampilkan tautan Masuk dan Daftar Akun', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 401 }) });
    renderWithProviders(<Navbar />);

    expect(await screen.findByRole('link', { name: 'Masuk' })).toHaveAttribute('href', '/login');
    expect(screen.getByRole('link', { name: 'Daftar Akun' })).toHaveAttribute('href', '/register');
    expect(screen.queryByRole('button', { name: 'Keluar' })).not.toBeInTheDocument();
  });

  it('sudah masuk: menampilkan nama, badge peran, tautan ruang kerja sesuai peran, dan tombol Keluar', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: rina } }) });
    renderWithProviders(<Navbar />);

    const roleLink = await screen.findByRole('link', { name: 'Ruang Penjual' });
    expect(roleLink).toHaveAttribute('href', '/seller');
    expect(roleLink).toHaveAttribute('aria-current', 'page');
    expect(screen.getByText('Rina Amelia')).toBeInTheDocument();
    expect(screen.getByText('SELLER')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Keluar' })).toBeEnabled();
  });

  it('Keluar: memanggil logout, membersihkan sesi, dan menampilkan toast', async () => {
    const calls = installFetchMock({
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: rina } }),
      '/api/auth/logout': () => ({ status: 200, body: { message: 'Berhasil keluar' } }),
    });
    renderWithProviders(<Navbar />);

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Keluar' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Anda telah keluar dari sesi.'));
    expect(countCalls(calls, '/api/auth/logout')).toBe(1);
    expect(await screen.findByRole('link', { name: 'Masuk' })).toBeInTheDocument();
  });
});
