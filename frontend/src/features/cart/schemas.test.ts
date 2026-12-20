import { addCartItemSchema, updateCartItemSchema } from './schemas';

describe('addCartItemSchema', () => {
  const productId = '3f1c9a2e-8b4d-4a7c-9f10-2d5e6b7c8d90';

  it('menerima payload valid dan mengubah qty menjadi angka', () => {
    const result = addCartItemSchema.safeParse({ productId, qty: '2' });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.qty).toBe(2);
  });

  it('menolak qty nol dan productId bukan UUID', () => {
    const result = addCartItemSchema.safeParse({ productId: 'bukan-uuid', qty: 0 });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      expect(messages).toContain('Produk tidak valid.');
      expect(messages).toContain('Qty minimal 1.');
    }
  });
});

describe('updateCartItemSchema', () => {
  it('menolak qty pecahan', () => {
    const result = updateCartItemSchema.safeParse({ qty: 1.5 });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toBe('Qty harus bilangan bulat.');
  });
});
