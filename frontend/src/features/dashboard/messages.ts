import { ApiError } from '@/lib/api';

export const DASHBOARD_ERROR_TITLE = 'Gagal memuat data dashboard.';

export function dashboardErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 401) return 'Sesi Anda berakhir. Silakan masuk kembali.';
    if (error.statusCode === 403) return 'Anda tidak memiliki akses ke dashboard penjualan.';
    if (error.statusCode === 400) return 'Permintaan dashboard tidak valid.';
    return error.message || 'Periksa koneksi internet Anda, lalu coba lagi.';
  }
  return 'Periksa koneksi internet Anda, lalu coba lagi.';
}
