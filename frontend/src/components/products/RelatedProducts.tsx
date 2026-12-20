import Link from 'next/link';
import { ProductGrid } from '@/components/products/ProductGrid';
import { buttonClasses } from '@/components/ui/button';
import { useCatalogProducts } from '@/features/products/queries';

export function RelatedProducts({ excludeId }: { excludeId: string }) {
  const query = useCatalogProducts({ sort: 'popular', limit: 4 });
  const products = query.data?.data.filter((product) => product.id !== excludeId).slice(0, 4);

  return (
    <section aria-labelledby="produk-lainnya" className="space-y-6 border-t border-line pt-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-body text-sm font-medium text-ink-muted">Rekomendasi</p>
          <h2 id="produk-lainnya" className="font-display text-2xl font-semibold tracking-tight text-ink">
            Produk lainnya
          </h2>
        </div>
        <Link href="/catalog" className={buttonClasses('secondary')}>
          Lihat semua
        </Link>
      </div>

      <ProductGrid
        products={products}
        isLoading={query.isPending}
        isError={query.isError}
        onRetry={() => void query.refetch()}
        skeletonCount={4}
        emptyMessage="Belum ada produk lain untuk ditampilkan."
      />
    </section>
  );
}
