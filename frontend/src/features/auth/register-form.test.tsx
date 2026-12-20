

import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { countCalls, installFetchMock, type MockCall } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import { RegisterForm } from './register-form';

jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const created = { id: 'u3', email: 'rina@contoh.com', name: 'Rina', role: 'SELLER', createdAt: '2026-12-06T08:00:00.000Z' };

function registerBody(calls: MockCall[]) {
  const call = calls.find((item) => item.url === '/api/auth/register');
  return call ? JSON.parse(String(call.init.body)) : undefined;
}

async function fillForm(password: string) {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText(/Nama Lengkap/), 'Rina Amelia');
  await user.type(screen.getByLabelText(/Alamat Email/), 'rina@contoh.com');
  await user.type(screen.getByLabelText(/Kata Sandi/), password);
  return user;
}

afterEach(() => jest.clearAllMocks());

describe('RegisterForm', () => {
  it('kata sandi lemah: menampilkan copy aturan password dan tidak memanggil API', async () => {
    const calls = installFetchMock({ '/api/auth/refresh': () => ({ status: 401 }) });
    renderWithProviders(<RegisterForm />);
    const user = await fillForm('password');

    await user.click(screen.getByRole('button', { name: 'Buat Akun' }));

    expect(
      await screen.findByText('Kata sandi minimal 8 karakter serta wajib memuat huruf besar, huruf kecil, dan angka.'),
    ).toBeInTheDocument();
    expect(countCalls(calls, '/api/auth/register')).toBe(0);
  });

  it('memilih peran SELLER lalu mengirim registrasi dengan toast sukses', async () => {
    const calls = installFetchMock({
      '/api/auth/refresh': () => ({ status: 401 }),
      '/api/auth/register': () => ({ status: 201, body: { accessToken: 'tok', user: created } }),
    });
    renderWithProviders(<RegisterForm />);
    const user = await fillForm('Password123');

    await user.click(screen.getByRole('radio', { name: /Penjual \(SELLER\)/ }));
    expect(screen.getByRole('radio', { name: /Penjual \(SELLER\)/ })).toBeChecked();
    await user.click(screen.getByRole('button', { name: 'Buat Akun' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Akun berhasil dibuat.'));
    expect(registerBody(calls)).toEqual({
      role: 'SELLER',
      name: 'Rina Amelia',
      email: 'rina@contoh.com',
      password: 'Password123',
    });
  });

  it('email duplikat (409): menampilkan Alert, error pada field email, dan toast', async () => {
    installFetchMock({
      '/api/auth/refresh': () => ({ status: 401 }),
      '/api/auth/register': () => ({ status: 409, body: { statusCode: 409, message: 'Email sudah terdaftar' } }),
    });
    renderWithProviders(<RegisterForm />);
    const user = await fillForm('Password123');

    await user.click(screen.getByRole('button', { name: 'Buat Akun' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Alamat email ini sudah terdaftar. Silakan masuk atau gunakan email lain.',
    );
    expect(screen.getByText('Email sudah terdaftar.')).toBeInTheDocument();
    expect(screen.getByLabelText(/Alamat Email/)).toHaveAttribute('aria-invalid', 'true');
    expect(toast.error).toHaveBeenCalledWith('Alamat email ini sudah terdaftar. Silakan masuk atau gunakan email lain.');
  });
});
