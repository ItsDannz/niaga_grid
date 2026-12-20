import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatRupiah } from '@/features/dashboard/format';
import type { TopProduct } from '@/features/dashboard/types';

interface TopProductsTableProps {
  products: TopProduct[];
  loading?: boolean;
}

export function TopProductsTable({ products, loading = false }: TopProductsTableProps) {
  return (
    <section aria-labelledby="top-produk">
      <Card className="h-full p-0">
        <div className="px-4 pb-3 pt-5 sm:px-6">
          <h2 id="top-produk" className="font-display text-xl font-semibold tracking-tight text-ink">
            Top 5 Produk
          </h2>
          <p className="mt-1 text-xs text-ink-muted">Berdasarkan jumlah terjual (pesanan non-dibatalkan).</p>
        </div>

        {loading ? (
          <div role="status" aria-busy="true" className="space-y-3 px-4 pb-5 sm:px-6">
            <span className="sr-only">Memuat top produk...</span>
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-5 w-full rounded-badge" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="border-t border-line px-4 py-6 text-sm text-ink-soft sm:px-6">
            Belum ada penjualan.
          </p>
        ) : (
          <div className="overflow-x-auto border-t border-line">
            <table className="w-full min-w-[520px] text-sm">
              <caption className="sr-only">Lima produk terlaris milik Anda</caption>
              <thead className="bg-subtle text-left font-display text-xs font-medium tracking-tight text-ink-soft">
                <tr>
                  <th scope="col" className="px-4 py-3 sm:px-6">
                    Produk
                  </th>
                  <th scope="col" className="px-4 py-3">
                    SKU
                  </th>
                  <th scope="col" className="px-4 py-3 text-right">
                    Terjual
                  </th>
                  <th scope="col" className="px-4 py-3 text-right sm:pr-6">
                    Revenue
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {products.map((product, index) => (
                  <tr key={product.productId}>
                    <td className="px-4 py-3 sm:px-6">
                      <div className="flex items-center gap-2">
                        <span className="w-4 shrink-0 text-xs tabular-nums text-ink-muted">{index + 1}.</span>
                        <span className="min-w-0 max-w-[14rem] truncate font-medium text-ink">{product.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-mono text-xs text-ink-soft">{product.sku}</span>
                    </td>
                    <td className="px-4 py-3 text-right font-body tabular-nums text-ink">{product.qtySold}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-ink sm:pr-6">
                      {formatRupiah(product.revenue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </section>
  );
}
