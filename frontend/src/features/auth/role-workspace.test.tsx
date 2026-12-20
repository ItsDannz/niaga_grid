import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { countCalls, installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import { RoleWorkspace } from './role-workspace';

jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));

const seller = { id: 's1', email: 'seller@contoh.com', name: 'Rina Amelia', role: 'SELLER', createdAt: '2026-12-06T08:00:00.000Z' };
const customer = { id: 'u1', email: 'customer@contoh.com', name: 'Siti Rahma', role: 'CUSTOMER', createdAt: '2026-12-06T08:00:00.000Z' };

describe('RoleWorkspace', () => {
  it('menampilkan modul operasional penjual tanpa kartu profil dan status otorisasi', async () => {
    installFetchMock({
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: seller } }),
      '/api/auth/me': () => ({ status: 200, body: seller }),
      '/api/seller/profile': () => ({
        status: 200,
        body: { ...seller, storeAddress: 'Jl. Raya Darmo No. 10', storeCity: 'Surabaya', storeProvince: 'Jawa Timur' },
      }),
    });

    renderWithProviders(<RoleWorkspace role="SELLER" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Ruang Kerja Penjual' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Modul Operasional' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Dashboard Penjualan' })).toHaveAttribute('href', '/seller/dashboard');
    expect(await screen.findByDisplayValue('Jl. Raya Darmo No. 10')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Profil Akun' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Ubah Kata Sandi' })).toBeInTheDocument();
    expect(screen.getByLabelText(/Nama Lengkap/)).toHaveValue('Rina Amelia');
    expect(screen.getByLabelText(/Alamat Email/)).toHaveValue('seller@contoh.com');
    expect(screen.getByLabelText(/Kata Sandi Saat Ini/)).toBeInTheDocument();
    expect(screen.queryByText('Profil Akun Aktif')).not.toBeInTheDocument();
    expect(screen.queryByText('Status Otorisasi Peran')).not.toBeInTheDocument();
    expect(screen.queryByText('Muat Ulang Profil')).not.toBeInTheDocument();
    expect(screen.queryByText('Periksa Ulang')).not.toBeInTheDocument();
  });

  it('saat profil toko gagal dimuat: menampilkan Alert dengan tombol Coba Lagi', async () => {
    installFetchMock({
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: seller } }),
      '/api/auth/me': () => ({ status: 200, body: seller }),
      '/api/seller/profile': () => ({ status: 500 }),
    });

    renderWithProviders(<RoleWorkspace role="SELLER" />);

    expect(await screen.findByText('Data belum dapat dimuat')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: 'Coba Lagi' }).length).toBeGreaterThan(0);
  });

  it('CUSTOMER: tombol Keluar merah ada di ruang kerja dan memanggil logout', async () => {
    const calls = installFetchMock({
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: customer } }),
      '/api/auth/me': () => ({ status: 200, body: customer }),
      '/api/auth/logout': () => ({ status: 200, body: { message: 'Berhasil keluar' } }),
    });

    renderWithProviders(<RoleWorkspace role="CUSTOMER" />);

    expect(screen.getByRole('heading', { level: 1, name: 'Ruang Kerja Pelanggan' })).toBeInTheDocument();
    const button = await screen.findByRole('button', { name: 'Keluar' });
    expect(button.className).toContain('bg-danger');
    await userEvent.setup().click(button);

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Anda telah keluar dari sesi.'));
    expect(countCalls(calls, '/api/auth/logout')).toBe(1);
  });
});
