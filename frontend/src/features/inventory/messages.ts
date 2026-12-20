import { ApiError } from '@/lib/api';

export function inventoryErrorMessage(error: unknown, fallback = 'Stok gagal diperbarui. Coba lagi.'): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 401) return 'Sesi Anda berakhir. Silakan masuk kembali.';
    if (error.statusCode === 403) return 'Anda tidak memiliki akses ke pesanan/produk ini.';
    if (error.statusCode === 404) return 'Pesanan/produk tidak ditemukan.';
    if (error.statusCode === 400) {
      if (/negatif|negative/i.test(error.message)) return 'Stok tidak boleh negatif.';
      return error.message || 'Stok tidak valid.';
    }
    return error.message || fallback;
  }
  return fallback;
}
