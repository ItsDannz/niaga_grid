import { buildSellerOrdersPath } from './queries';
import { sellerOrdersQuerySchema, updateOrderStatusSchema } from './schemas';

describe('buildSellerOrdersPath', () => {
  it('menyertakan status dan pagination', () => {
    expect(buildSellerOrdersPath({ status: 'PROCESSING', page: 2, limit: 20 })).toBe(
      '/seller/orders?status=PROCESSING&page=2&limit=20',
    );
  });

  it('memakai default page=1 limit=10 tanpa status', () => {
    expect(buildSellerOrdersPath({})).toBe('/seller/orders?page=1&limit=10');
  });
});

describe('schema seller orders', () => {
  it('menolak status di luar enum', () => {
    expect(sellerOrdersQuerySchema.safeParse({ status: 'LOST' }).success).toBe(false);
  });

  it('menolak limit di atas 50 (sama dengan DTO)', () => {
    expect(updateOrderStatusSchema.safeParse({ status: 'SHIPPED' }).success).toBe(true);
    expect(sellerOrdersQuerySchema.safeParse({ limit: 51 }).success).toBe(false);
  });
});
