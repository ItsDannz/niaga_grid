

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { countCalls, installFetchMock, type MockCall } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import { LoginForm } from './login-form';

jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const budi = { id: 'u2', email: 'budi@contoh.com', name: 'Budi', role: 'CUSTOMER', createdAt: '2026-12-06T08:00:00.000Z' };

function loginBody(calls: MockCall[]) {
  const call = calls.find((item) => item.url === '/api/auth/login');
  return call ? JSON.parse(String(call.init.body)) : undefined;
}

afterEach(() => jest.clearAllMocks());

describe('LoginForm', () => {
  it('menampilkan error per field dan menandai input tidak valid saat dikirim kosong', async () => {
    const calls = installFetchMock({ '/api/auth/refresh': () => ({ status: 401 }) });
    renderWithProviders(<LoginForm />);

    await userEvent.setup().click(await screen.findByRole('button', { name: 'Masuk Sekarang' }));

    expect(await screen.findByText('Alamat email wajib diisi.')).toBeInTheDocument();
    expect(screen.getByText('Kata sandi wajib diisi.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Alamat Email/)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(/Alamat Email/)).toHaveAttribute('aria-describedby', 'login-email-error');
    expect(countCalls(calls, '/api/auth/login')).toBe(0);
  });

  it('kredensial salah (401): menampilkan Alert dan toast dengan copy design.md', async () => {
    installFetchMock({
      '/api/auth/refresh': () => ({ status: 401 }),
      '/api/auth/login': () => ({ status: 401, body: { statusCode: 401, message: 'Email atau kata sandi salah' } }),
    });
    renderWithProviders(<LoginForm />);
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(/Alamat Email/), 'budi@contoh.com');
    await user.type(screen.getByLabelText(/Kata Sandi/), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Masuk Sekarang' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Email atau kata sandi yang Anda masukkan salah.');
    expect(toast.error).toHaveBeenCalledWith('Email atau kata sandi yang Anda masukkan salah.');
  });

  it('mengirim email yang sudah dinormalkan dan menampilkan toast sukses dengan nama pengguna', async () => {
    const calls = installFetchMock({
      '/api/auth/refresh': () => ({ status: 401 }),
      '/api/auth/login': () => ({ status: 200, body: { accessToken: 'tok', user: budi } }),
    });
    renderWithProviders(<LoginForm />);
    const user = userEvent.setup();

    await user.type(await screen.findByLabelText(/Alamat Email/), '  Budi@Contoh.com ');
    await user.type(screen.getByLabelText(/Kata Sandi/), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Masuk Sekarang' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Berhasil masuk sebagai Budi.'));
    expect(loginBody(calls)).toEqual({ email: 'budi@contoh.com', password: 'Password123' });
  });
});
