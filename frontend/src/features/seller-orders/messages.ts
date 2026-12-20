import { ApiError } from '@/lib/api';

export function sellerOrderErrorMessage(
  error: unknown,
  fallback = 'Pesanan gagal diproses. Coba lagi.',
): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 401) return 'Sesi Anda berakhir. Silakan masuk kembali.';
    if (error.statusCode === 403) return 'Anda tidak memiliki akses ke pesanan/produk ini.';
    if (error.statusCode === 404) return 'Pesanan/produk tidak ditemukan.';
    if (error.statusCode === 409) {
      return 'Status pesanan tidak dapat diubah karena sudah diproses pihak lain. Muat ulang untuk data terbaru.';
    }
    if (error.statusCode === 400) return error.message || 'Status pesanan tidak valid.';
    return error.message || fallback;
  }
  return fallback;
}

export function sellerOrdersListErrorMessage(error: unknown): string {
  return sellerOrderErrorMessage(error, 'Pesanan masuk gagal dimuat. Coba lagi.');
}
