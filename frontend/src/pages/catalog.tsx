import { useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { AppLayout } from '@/components/layout/AppLayout';
import { CatalogFilters } from '@/components/products/CatalogFilters';
import { CatalogPagination } from '@/components/products/CatalogPagination';
import { ProductGrid } from '@/components/products/ProductGrid';
import { useCatalogProducts, useCategories } from '@/features/products/queries';
import { productErrorMessage } from '@/features/products/messages';
import type { CatalogQuery } from '@/features/products/types';
import { ApiError } from '@/lib/api';

const DEFAULT_FILTERS: CatalogQuery = { sort: 'newest', page: 1, limit: 12 };

function queryParam(value: string | string[] | undefined): string | undefined {
  return typeof value === 'string' && value ? value : undefined;
}

export default function CatalogPage() {
  const router = useRouter();
  const [overrides, setOverrides] = useState<Partial<CatalogQuery>>({});
  const categories = useCategories();

  const routedFilters: CatalogQuery = {
    ...DEFAULT_FILTERS,
    q: queryParam(router.query.q),
    category: queryParam(router.query.category),
  };
  const filters: CatalogQuery = { ...routedFilters, ...overrides };
  const products = useCatalogProducts(filters);
  const initialLoading = products.isPending && !products.data;
  const errorMessage =
    products.error instanceof ApiError && products.error.statusCode < 500
      ? productErrorMessage(products.error)
      : undefined;

  function patchFilters(patch: Partial<CatalogQuery>) {
    setOverrides((current) => ({ ...current, ...patch, page: patch.page ?? 1 }));
  }

  function resetFilters() {
    setOverrides({ ...DEFAULT_FILTERS, q: undefined, category: undefined });
  }

  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Katalog Produk | NiagaGrid</title>
        <meta name="description" content="Telusuri produk NiagaGrid dengan pencarian, filter, dan pengurutan." />
      </Head>

      <div className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Katalog Produk</h1>
          <p className="mt-2 text-sm text-ink-soft sm:text-base">
            Cari produk berdasarkan nama atau deskripsi, lalu saring sesuai kebutuhan Anda.
          </p>
        </div>

        <CatalogFilters
          value={filters}
          categories={categories.data ?? []}
          categoriesLoading={categories.isPending}
          categoriesError={categories.isError}
          disabled={initialLoading}
          onPatch={patchFilters}
          onReset={resetFilters}
        />

        <ProductGrid
          products={products.data?.data}
          isLoading={initialLoading}
          isError={products.isError}
          onRetry={() => void products.refetch()}
          errorMessage={errorMessage}
        />

        {products.data && !products.isError ? (
          <CatalogPagination
            meta={products.data.meta}
            onPageChange={(page) => patchFilters({ page })}
            disabled={products.isFetching}
            isFetching={products.isFetching}
          />
        ) : null}
      </div>
    </AppLayout>
  );
}
