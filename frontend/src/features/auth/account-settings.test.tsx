import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'sonner';
import { installFetchMock } from '@/test/fetch-mock';
import { renderWithProviders } from '@/test/render';
import { PasswordSettings, ProfileSettings } from './account-settings';

jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn(), info: jest.fn() } }));

const seller = { id: 's1', email: 'seller@contoh.com', name: 'Rina Amelia', role: 'SELLER' as const, createdAt: '2026-12-06T08:00:00.000Z' };

describe('Pengaturan akun', () => {
  it('menyimpan perubahan nama dan email seller lewat PATCH /api/auth/me', async () => {
    const updated = { ...seller, name: 'Rina Store', email: 'toko@contoh.com' };
    const calls = installFetchMock({
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: seller } }),
      '/api/auth/me': (init) => ({ status: 200, body: init.method === 'PATCH' ? updated : seller }),
    });

    renderWithProviders(<ProfileSettings user={seller} />);
    await screen.findByRole('heading', { name: 'Profil Akun' });

    const nameInput = screen.getByLabelText(/Nama Lengkap/);
    const emailInput = screen.getByLabelText(/Alamat Email/);
    await userEvent.setup().clear(nameInput);
    await userEvent.setup().type(nameInput, 'Rina Store');
    await userEvent.setup().clear(emailInput);
    await userEvent.setup().type(emailInput, 'toko@contoh.com');
    await userEvent.setup().click(screen.getByRole('button', { name: 'Simpan Profil' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Profil akun berhasil diperbarui.'));
    const patch = calls.find((call) => call.url === '/api/auth/me' && call.init.method === 'PATCH');
    expect(patch).toBeTruthy();
    expect(JSON.parse(String(patch?.init.body))).toEqual({ name: 'Rina Store', email: 'toko@contoh.com' });
    expect(nameInput).toHaveValue('Rina Store');
    expect(emailInput).toHaveValue('toko@contoh.com');
  });

  it('mengubah kata sandi seller dan menolak konfirmasi yang tidak sama', async () => {
    const calls = installFetchMock({
      '/api/auth/refresh': () => ({ status: 200, body: { accessToken: 't', user: seller } }),
      '/api/auth/me/password': () => ({ status: 200, body: { message: 'Kata sandi berhasil diperbarui' } }),
    });

    renderWithProviders(<PasswordSettings />);
    await screen.findByRole('heading', { name: 'Ubah Kata Sandi' });

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/Kata Sandi Saat Ini/), 'Password123');
    await user.type(screen.getByLabelText(/^Kata Sandi Baru/), 'NewPassword456');
    await user.type(screen.getByLabelText(/Konfirmasi Kata Sandi Baru/), 'Berbeda789');
    await user.click(screen.getByRole('button', { name: 'Perbarui Kata Sandi' }));
    expect(await screen.findByText('Konfirmasi kata sandi tidak sama.')).toBeInTheDocument();
    expect(calls.some((call) => call.url === '/api/auth/me/password')).toBe(false);

    await user.clear(screen.getByLabelText(/Konfirmasi Kata Sandi Baru/));
    await user.type(screen.getByLabelText(/Konfirmasi Kata Sandi Baru/), 'NewPassword456');
    await user.click(screen.getByRole('button', { name: 'Perbarui Kata Sandi' }));

    await waitFor(() => expect(toast.success).toHaveBeenCalledWith('Kata sandi berhasil diperbarui.'));
    const patch = calls.find((call) => call.url === '/api/auth/me/password');
    expect(patch?.init.method).toBe('PATCH');
    expect(JSON.parse(String(patch?.init.body))).toEqual({
      currentPassword: 'Password123',
      newPassword: 'NewPassword456',
    });
  });
});
