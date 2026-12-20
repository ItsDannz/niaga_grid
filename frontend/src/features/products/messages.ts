import { ApiError } from '@/lib/api';

export const MAX_IMAGE_MB = 5;
export const MAX_IMAGES = 5;
export const ACCEPTED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export const UPLOAD_TYPE_MESSAGE = 'Format gambar tidak didukung. Gunakan JPEG, PNG, atau WebP.';
export const UPLOAD_SIZE_MESSAGE = 'Ukuran file melebihi 5 MB. Silakan pilih gambar yang lebih kecil.';

export function validateImageFile(file: File): string | null {
  if (file.type && !ACCEPTED_IMAGE_TYPES.includes(file.type as (typeof ACCEPTED_IMAGE_TYPES)[number])) {
    return UPLOAD_TYPE_MESSAGE;
  }
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) {
    return UPLOAD_SIZE_MESSAGE;
  }
  return null;
}

export function imageErrorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 413) return UPLOAD_SIZE_MESSAGE;
    if (error.statusCode === 400 && /tipe file|format gambar|not supported/i.test(error.message)) {
      return UPLOAD_TYPE_MESSAGE;
    }
    if (error.statusCode === 403) return 'Anda tidak memiliki izin untuk mengubah produk ini.';
    if (error.statusCode === 404) return 'Produk atau gambar tidak ditemukan.';
    return error.message;
  }
  return 'Gambar gagal diunggah. Coba lagi.';
}

export function productErrorMessage(error: unknown, fallback = 'Produk gagal diproses. Coba lagi.'): string {
  if (error instanceof ApiError) {
    if (error.statusCode === 401) return 'Sesi Anda berakhir. Silakan masuk kembali.';
    if (error.statusCode === 403) return 'Anda tidak memiliki izin untuk mengubah produk ini.';
    if (error.statusCode === 404) return 'Produk tidak ditemukan.';
    if (error.statusCode === 413) return UPLOAD_SIZE_MESSAGE;
    return error.message || fallback;
  }
  return fallback;
}
