import { ApiError } from '@/lib/api';

const NETWORK_ERROR = 'Tidak dapat terhubung ke server. Periksa koneksi Anda, lalu coba lagi.';
const SERVER_ERROR = 'Terjadi kesalahan pada server. Coba lagi beberapa saat.';
const CSRF_ERROR = 'Permintaan ditolak. Muat ulang halaman, lalu coba lagi.';

function fallbackMessage(error: ApiError): string {
  if (error.statusCode === 403) return CSRF_ERROR;
  if (error.statusCode >= 500) return SERVER_ERROR;
  return `Permintaan belum berhasil (kode ${error.statusCode}). Coba lagi beberapa saat.`;
}

export function loginErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  if (error.statusCode === 401) return 'Email atau kata sandi yang Anda masukkan salah.';
  if (error.statusCode === 400) return 'Data login belum valid. Periksa kembali email dan kata sandi Anda.';
  return fallbackMessage(error);
}

export function registerErrorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return NETWORK_ERROR;
  if (error.statusCode === 409) return 'Alamat email ini sudah terdaftar. Silakan masuk atau gunakan email lain.';
  if (error.statusCode === 400) return 'Data registrasi belum valid. Periksa kembali isian Anda.';
  return fallbackMessage(error);
}
