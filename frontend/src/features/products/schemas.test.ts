import { productFormSchema } from './schemas';

const VALID = {
  name: 'Headphone Bluetooth Pro',
  description: 'Headphone nirkabel dengan baterai 30 jam.',
  price: 899000,
  stock: 25,
  categoryId: '3f1c9a2e-8b4d-4a7c-9f10-2d5e6b7c8d90',
};

describe('productFormSchema', () => {
  it('menerima payload valid dan mengubah nilai form menjadi angka', () => {
    const result = productFormSchema.safeParse({ ...VALID, price: '899000', stock: '25' });

    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.price).toBe(899000);
      expect(result.data.stock).toBe(25);
    }
  });

  it('menolak nama kosong, harga nol, dan stok negatif dengan pesan per field', () => {
    const result = productFormSchema.safeParse({ ...VALID, name: '  ', price: 0, stock: -1 });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      expect(messages).toContain('Nama produk wajib diisi.');
      expect(messages).toContain('Harga minimal Rp 1.');
      expect(messages).toContain('Stok tidak boleh negatif.');
    }
  });

  it('mewajibkan kategori berformat UUID', () => {
    const result = productFormSchema.safeParse({ ...VALID, categoryId: 'bukan-uuid' });

    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0]?.message).toBe('Kategori tidak valid.');
    }
  });
});
