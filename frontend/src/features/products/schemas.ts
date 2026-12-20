import { z } from 'zod';

export const productFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Nama produk wajib diisi.')
    .max(200, 'Nama produk maksimal 200 karakter.'),
  description: z
    .string()
    .trim()
    .min(1, 'Deskripsi wajib diisi.')
    .max(5000, 'Deskripsi maksimal 5.000 karakter.'),
  price: z.coerce
    .number({ error: 'Harga wajib diisi.' })
    .int('Harga harus bilangan bulat.')
    .min(1, 'Harga minimal Rp 1.'),
  stock: z.coerce
    .number({ error: 'Stok wajib diisi.' })
    .int('Stok harus bilangan bulat.')
    .min(0, 'Stok tidak boleh negatif.'),
  categoryId: z
    .string()
    .min(1, 'Pilih kategori produk.')
    .uuid('Kategori tidak valid.'),
  isActive: z.boolean().optional(),
});

export type ProductFormValues = z.input<typeof productFormSchema>;
export type ProductFormOutput = z.output<typeof productFormSchema>;
