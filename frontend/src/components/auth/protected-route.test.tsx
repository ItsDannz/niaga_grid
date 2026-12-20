

import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '@/test/render';
import { installFetchMock } from '@/test/fetch-mock';
import { ProtectedRoute } from './protected-route';

const mockReplace = jest.fn();
jest.mock('next/router', () => ({
  useRouter: () => ({ replace: mockReplace, pathname: '/seller' }),
}));

const seller = { id: 's1', email: 'seller@contoh.com', name: 'Rina', role: 'SELLER', createdAt: '2026-12-06T08:00:00.000Z' };
const customer = { ...seller, id: 'c1', email: 'budi@contoh.com', name: 'Budi', role: 'CUSTOMER' };

beforeEach(() => mockReplace.mockClear());

function renderGuarded(allowedRoles?: ('CUSTOMER' | 'SELLER')[]) {
  return renderWithProviders(
    <ProtectedRoute allowedRoles={allowedRoles}>
      <p>Isi rahasia ruang kerja</p>
    </ProtectedRoute>,
  );
}

describe('ProtectedRoute', () => {
  it('saat bootstrap masih berjalan: menunggu tanpa redirect, lalu mengalihkan setelah selesai', async () => {

    let respond!: (response: Response) => void;
    global.fetch = jest.fn(
      () =>
        new Promise<Response>((resolve) => {
          respond = resolve;
        }),
    ) as unknown as typeof fetch;

    renderGuarded(['SELLER']);

    expect(screen.getByRole('status')).toHaveTextContent('Memuat sesi Anda...');
    expect(screen.queryByText('Isi rahasia ruang kerja')).not.toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();

    respond({ ok: false, status: 401, text: async () => '' } as unknown as Response);

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'));
  });

  it('tanpa sesi: mengalihkan ke /login dan tidak merender isi', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 401 }) });

    renderGuarded(['SELLER']);

    await waitFor(() => expect(mockReplace).toHaveBeenCalledWith('/login'));
    expect(screen.queryByText('Isi rahasia ruang kerja')).not.toBeInTheDocument();
  });

  it('peran tidak sesuai: menampilkan Akses Ditolak (403) dengan tautan ke ruang kerja sendiri', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: customer } }) });

    renderGuarded(['SELLER']);

    expect(await screen.findByRole('heading', { name: 'Akses Ditolak (403)' })).toBeInTheDocument();
    expect(screen.getByText(/peran SELLER\. Akun Anda saat ini: CUSTOMER\./)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kembali ke Ruang Kerja Saya' })).toHaveAttribute('href', '/customer');
    expect(screen.queryByText('Isi rahasia ruang kerja')).not.toBeInTheDocument();
    expect(mockReplace).not.toHaveBeenCalled();
  });

  it('peran sesuai: merender isi halaman', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: seller } }) });

    renderGuarded(['SELLER']);

    expect(await screen.findByText('Isi rahasia ruang kerja')).toBeInTheDocument();
  });

  it('kegagalan bootstrap non-401: menampilkan panel Coba Lagi, bukan redirect', async () => {
    installFetchMock({ '/api/auth/refresh': () => ({ status: 500 }) });

    renderGuarded(['SELLER']);

    expect(await screen.findByRole('alert')).toHaveTextContent('Sesi tidak dapat diperiksa');
    expect(screen.getByRole('button', { name: 'Coba Lagi' })).toBeEnabled();
    expect(mockReplace).not.toHaveBeenCalled();
  });
});
