import { ApiError } from '@/lib/api';

export const CART_EMPTY_MESSAGE = 'Keranjang masih kosong. Jelajahi katalog untuk mulai belanja.';

export function cartErrorMessage(error: unknown, fallback = 'Keranjang gagal diproses. Coba lagi.'): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 401) return 'Sesi Anda berakhir. Silakan masuk kembali.';
    if (error.statusCode === 403) return 'Anda tidak memiliki akses ke keranjang ini.';
    if (error.statusCode === 404) return 'Item keranjang tidak ditemukan.';
    if (error.statusCode === 400) {
      if (/kosong/i.test(error.message)) return 'Keranjang Anda kosong.';
      if (/stok|stock/i.test(error.message)) return 'Jumlah melebihi stok tersedia.';
      return error.message || fallback;
    }
    return error.message || fallback;
  }
  return fallback;
}
