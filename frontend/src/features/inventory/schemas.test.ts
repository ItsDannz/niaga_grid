import { buildInventoryPath } from './queries';
import { updateStockSchema } from './schemas';
import { stockStatusLabel, stockStatusTone } from './format';

describe('buildInventoryPath', () => {
  it('menyertakan filter dan pagination', () => {
    expect(buildInventoryPath({ filter: 'low', page: 3, limit: 25 })).toBe(
      '/seller/inventory?filter=low&page=3&limit=25',
    );
  });

  it('memakai default filter=all page=1 limit=10', () => {
    expect(buildInventoryPath({})).toBe('/seller/inventory?filter=all&page=1&limit=10');
  });
});

describe('updateStockSchema', () => {
  it('menerima bilangan bulat >= 0', () => {
    expect(updateStockSchema.safeParse({ stock: 0 }).success).toBe(true);
    expect(updateStockSchema.safeParse({ stock: 12 }).success).toBe(true);
  });

  it('menolak stok negatif dengan pesan microcopy', () => {
    const result = updateStockSchema.safeParse({ stock: -1 });
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error.issues[0]?.message).toBe('Stok tidak boleh negatif.');
  });

  it('menolak pecahan dan nilai bukan angka', () => {
    expect(updateStockSchema.safeParse({ stock: 1.5 }).success).toBe(false);
    expect(updateStockSchema.safeParse({ stock: '12' }).success).toBe(false);
  });
});

describe('indikator stok', () => {
  it.each([
    [{ outOfStock: true, lowStock: false }, 'Stok habis', 'danger'],
    [{ outOfStock: false, lowStock: true }, 'Stok menipis', 'warning'],
    [{ outOfStock: false, lowStock: false }, 'Aman', 'success'],
  ] as const)('memetakan flag server ke label/tone', (flags, label, tone) => {
    expect(stockStatusLabel(flags)).toBe(label);
    expect(stockStatusTone(flags)).toBe(tone);
  });
});
