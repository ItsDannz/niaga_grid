import { createOrderSchema } from './schemas';

const VALID = {
  shippingName: 'Budi Santoso',
  shippingPhone: '0812-3456-7890',
  shippingAddress: 'Jl. Merdeka No. 10, Surabaya',
  shippingCity: 'Surabaya',
  shippingPostalCode: '60111',
};

describe('createOrderSchema', () => {
  it('menerima alamat valid dan memangkas spasi', () => {
    const result = createOrderSchema.safeParse({ ...VALID, shippingName: '  Budi Santoso  ' });

    expect(result.success).toBe(true);
    if (result.success) expect(result.data.shippingName).toBe('Budi Santoso');
  });

  it('mewajibkan seluruh field alamat', () => {
    const result = createOrderSchema.safeParse({
      shippingName: ' ',
      shippingPhone: '',
      shippingAddress: '',
      shippingCity: '',
      shippingPostalCode: '',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const messages = result.error.issues.map((issue) => issue.message);
      expect(messages).toContain('Nama penerima wajib diisi.');
      expect(messages).toContain('Alamat wajib diisi.');
      expect(messages).toContain('Kota wajib diisi.');
      expect(messages).toContain('Kode pos wajib diisi.');
    }
  });

  it('menolak nomor telepon yang tidak sesuai regex DTO', () => {
    const result = createOrderSchema.safeParse({ ...VALID, shippingPhone: 'abc' });

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toMatch(/Format nomor telepon tidak valid/);
  });
});
