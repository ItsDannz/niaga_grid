import Link from 'next/link';
import { ProductImage } from '@/components/products/ProductImage';
import { StockBadge } from '@/components/seller/StockBadge';
import { buttonClasses } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { LowStockProduct } from '@/features/dashboard/types';

interface LowStockPanelProps {
  products: LowStockProduct[];
  loading?: boolean;
}

export function LowStockPanel({ products, loading = false }: LowStockPanelProps) {
  return (
    <section aria-labelledby="stok-menipis">
      <div className="flex h-full flex-col gap-4 rounded-card bg-subtle p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 id="stok-menipis" className="font-display text-xl font-semibold tracking-tight text-ink">
              Stok Menipis
            </h2>
            <p className="mt-1 font-body text-xs font-medium text-ink-muted">Stok &lt; 10</p>
          </div>
          <Link href="/seller/inventory" className={buttonClasses('secondary')}>
            Kelola Inventaris
          </Link>
        </div>

        {loading ? (
          <div role="status" aria-busy="true" className="space-y-3">
            <span className="sr-only">Memuat produk stok menipis...</span>
            {Array.from({ length: 3 }, (_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="size-10 rounded-input" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/2 rounded-badge" />
                  <Skeleton className="h-3 w-1/3 rounded-badge" />
                </div>
              </div>
            ))}
          </div>
        ) : products.length === 0 ? (
          <p className="rounded-card border border-dashed border-line bg-subtle px-4 py-6 text-center text-sm text-ink-soft">
            Semua stok aman.
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {products.map((product) => (
              <li key={product.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <ProductImage
                  src={product.thumbnail}
                  alt={product.name}
                  className="size-10 shrink-0 rounded-input object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink">{product.name}</p>
                  <p className="truncate font-mono text-xs text-ink-muted">{product.sku}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-body text-sm tabular-nums text-ink">{product.stock}</span>
                  <StockBadge product={{ lowStock: true, outOfStock: product.stock <= 0 }} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
