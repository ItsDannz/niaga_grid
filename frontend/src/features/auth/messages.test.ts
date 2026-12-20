import { ApiError } from '@/lib/api';
import { loginErrorMessage, registerErrorMessage } from './messages';

describe('loginErrorMessage', () => {
  it('memetakan 401 ke copy kredensial salah dari design.md §7', () => {
    expect(loginErrorMessage(new ApiError(401, 'Email atau kata sandi salah'))).toBe(
      'Email atau kata sandi yang Anda masukkan salah.',
    );
  });

  it('kegagalan jaringan memakai pesan koneksi, bukan pesan teknis', () => {
    expect(loginErrorMessage(new TypeError('Failed to fetch'))).toBe(
      'Tidak dapat terhubung ke server. Periksa koneksi Anda, lalu coba lagi.',
    );
  });

  it('5xx memakai pesan server dan tidak membocorkan detail', () => {
    expect(loginErrorMessage(new ApiError(503, 'Database down'))).toBe(
      'Terjadi kesalahan pada server. Coba lagi beberapa saat.',
    );
  });
});

describe('registerErrorMessage', () => {
  it('memetakan 409 ke copy email duplikat', () => {
    expect(registerErrorMessage(new ApiError(409, 'Email sudah terdaftar'))).toBe(
      'Alamat email ini sudah terdaftar. Silakan masuk atau gunakan email lain.',
    );
  });

  it('memetakan 400 ke copy validasi umum', () => {
    expect(registerErrorMessage(new ApiError(400, 'name must be a string'))).toBe(
      'Data registrasi belum valid. Periksa kembali isian Anda.',
    );
  });
});
