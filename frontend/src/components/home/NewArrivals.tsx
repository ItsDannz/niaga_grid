import Link from 'next/link';
import { ProductGrid } from '@/components/products/ProductGrid';
import { buttonClasses } from '@/components/ui/button';
import { useCatalogProducts } from '@/features/products/queries';

export function NewArrivals() {
  const products = useCatalogProducts({ sort: 'newest', limit: 4 });

  return (
    <section aria-labelledby="home-new" className="space-y-7">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-body text-sm font-medium text-ink-muted">Baru masuk</p>
          <h2 id="home-new" className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            Baru di NiagaGrid
          </h2>
        </div>
        <Link href="/catalog" className={buttonClasses('secondary')}>
          Lihat semua
        </Link>
      </div>

      <ProductGrid
        products={products.data?.data}
        isLoading={products.isPending}
        isError={products.isError}
        onRetry={() => void products.refetch()}
        skeletonCount={4}
        emptyMessage="Belum ada produk yang dijual. Jadilah penjual pertama di NiagaGrid!"
      />
    </section>
  );
}
