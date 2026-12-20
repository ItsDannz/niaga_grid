import { ApiError } from '@/lib/api';

export function orderErrorMessage(error: unknown, fallback = 'Pesanan gagal diproses. Coba lagi.'): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 401) return 'Sesi Anda berakhir. Silakan masuk kembali.';
    if (error.statusCode === 403) return 'Anda tidak memiliki akses ke pesanan ini.';
    if (error.statusCode === 404) return 'Pesanan tidak ditemukan.';
    if (error.statusCode === 409) return 'Pesanan tidak dapat dibatalkan karena sudah diproses.';
    if (error.statusCode === 400) {
      if (/kosong/i.test(error.message)) return 'Keranjang Anda kosong.';
      if (/stok|stock/i.test(error.message)) {
        return 'Stok tidak mencukupi untuk salah satu produk di keranjang.';
      }
      return error.message || fallback;
    }
    return error.message || fallback;
  }
  return fallback;
}

export function ordersListErrorMessage(error: unknown): string {
  if (error instanceof ApiError && error.statusCode === 400) {
    return error.message || 'Filter pesanan tidak valid. Periksa kembali status dan rentang tanggal.';
  }
  return orderErrorMessage(error, 'Riwayat pesanan gagal dimuat. Coba lagi.');
}
