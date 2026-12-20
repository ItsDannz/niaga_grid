import { useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { CatalogPagination } from '@/components/products/CatalogPagination';
import { ProductImage } from '@/components/products/ProductImage';
import { StockBadge } from '@/components/seller/StockBadge';
import { StockEditor } from '@/components/seller/StockEditor';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { FormSelect } from '@/components/ui/form-field';
import { Skeleton } from '@/components/ui/skeleton';
import { inventoryErrorMessage } from '@/features/inventory/messages';
import { useInventory, useUpdateStock } from '@/features/inventory/queries';
import type { InventoryFilter, InventoryQuery } from '@/features/inventory/types';

const PAGE_SIZE = 10;

function InventorySkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-3 rounded-card border border-line bg-surface p-4">
      <span className="sr-only">Memuat inventaris...</span>
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-4" aria-hidden="true">
          <Skeleton className="size-12 rounded-input" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3 rounded-badge" />
            <Skeleton className="h-3 w-1/4 rounded-badge" />
          </div>
          <Skeleton className="h-9 w-24 rounded-control" />
        </div>
      ))}
    </div>
  );
}

export default function SellerInventoryPage() {
  const [filter, setFilter] = useState<InventoryFilter>('all');
  const [page, setPage] = useState(1);
  const query = useMemo<InventoryQuery>(() => ({ filter, page, limit: PAGE_SIZE }), [filter, page]);
  const inventory = useInventory(query);
  const updateStock = useUpdateStock();

  const products = inventory.data?.data ?? [];
  const initialLoading = inventory.isPending && !inventory.data;
  const hasFilter = filter !== 'all';

  const savingId = updateStock.isPending ? updateStock.variables?.id : undefined;

  function changeFilter(next: InventoryFilter) {
    setFilter(next);
    setPage(1);
  }

  function resetFilter() {
    setFilter('all');
    setPage(1);
  }

  async function saveStock(id: string, stock: number) {
    try {
      await updateStock.mutateAsync({ id, stock });
      toast.success('Stok diperbarui.');
    } catch (error) {
      toast.error(inventoryErrorMessage(error));
      throw error;
    }
  }

  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Inventaris | NiagaGrid</title>
        <meta name="description" content="Pantau dan perbarui stok produk Anda di NiagaGrid." />
      </Head>

      <ProtectedRoute allowedRoles={['SELLER']}>
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-display text-xs font-medium tracking-tight text-seller">Area Penjual</p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Inventaris</h1>
              <p className="mt-2 text-sm text-ink-soft sm:text-base">
                Pantau stok menipis dan stok habis, lalu perbarui jumlah stok produk Anda.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link href="/seller/orders" className={buttonClasses('secondary')}>
                Pesanan Masuk
              </Link>
              <Link href="/seller/products" className={buttonClasses('secondary')}>
                Kelola Produk
              </Link>
            </div>
          </div>

          <section
            aria-labelledby="filter-inventaris"
            className="rounded-card border border-line bg-surface p-4 motion-safe:transition-colors hover:border-brand"
          >
            <h2 id="filter-inventaris" className="sr-only">
              Filter inventaris
            </h2>
            <div className="grid gap-3 sm:grid-cols-[minmax(0,14rem)_auto] sm:items-end sm:justify-start">
              <FormSelect
                id="inventory-filter"
                label="Filter Stok"
                value={filter}
                disabled={inventory.isFetching}
                onChange={(event) => changeFilter(event.target.value as InventoryFilter)}
              >
                <option value="all">Semua</option>
                <option value="low">Stok Menipis</option>
                <option value="out">Stok Habis</option>
              </FormSelect>
              <Button variant="secondary" disabled={inventory.isFetching || !hasFilter} onClick={resetFilter}>
                Reset
              </Button>
            </div>
          </section>

          {initialLoading ? <InventorySkeleton /> : null}

          {inventory.isError ? (
            <Alert
              title="Inventaris tidak dapat dimuat"
              action={
                <Button variant="secondary" onClick={() => void inventory.refetch()}>
                  Coba Lagi
                </Button>
              }
            >
              Periksa koneksi internet Anda, lalu coba lagi.
            </Alert>
          ) : null}

          {inventory.data && !inventory.isError && products.length === 0 ? (
            <div className="rounded-card border border-dashed border-line bg-surface p-8 text-center motion-safe:transition-colors hover:border-brand">
              <h2 className="font-display text-xl font-semibold tracking-tight text-ink">
                {hasFilter ? 'Tidak ada produk pada filter ini' : 'Belum ada produk'}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
                {hasFilter
                  ? 'Ubah filter stok atau reset untuk melihat seluruh inventaris.'
                  : 'Belum ada produk. Tambahkan produk pertama Anda untuk mulai mengelola stok.'}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {hasFilter ? (
                  <Button variant="secondary" onClick={resetFilter}>
                    Reset Filter
                  </Button>
                ) : (
                  <Link href="/seller/products/new" className={buttonClasses('primary')}>
                    Tambah Produk
                  </Link>
                )}
              </div>
            </div>
          ) : null}

          {inventory.data && !inventory.isError && products.length > 0 ? (
            <div className="overflow-x-auto rounded-card border border-line bg-surface motion-safe:transition-colors hover:border-brand">
              <table className="w-full min-w-[760px] text-sm">
                <caption className="sr-only">Daftar inventaris produk milik Anda</caption>
                <thead className="border-b border-line bg-subtle text-left font-display text-xs font-medium tracking-tight text-ink-soft">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Produk
                    </th>
                    <th scope="col" className="px-4 py-3">
                      SKU
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Stok
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Status
                    </th>
                    <th scope="col" className="px-4 py-3 text-right">
                      Aksi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {products.map((product) => (
                    <tr key={product.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={product.thumbnail}
                            alt={product.name}
                            className="size-12 shrink-0 rounded-input object-cover"
                          />
                          <p className="min-w-0 max-w-[18rem] truncate font-medium text-ink">{product.name}</p>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-ink-soft">{product.sku}</span>
                      </td>
                      <td className="px-4 py-3 font-body tabular-nums text-ink">{product.stock}</td>
                      <td className="px-4 py-3">
                        <StockBadge product={product} />
                      </td>
                      <td className="px-4 py-3">
                        <StockEditor
                          product={product}
                          saving={savingId === product.id}
                          onSave={(stock) => saveStock(product.id, stock)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {inventory.data && !inventory.isError ? (
            <CatalogPagination
              meta={inventory.data.meta}
              onPageChange={setPage}
              disabled={inventory.isFetching}
              isFetching={inventory.isFetching}
            />
          ) : null}
        </div>
      </ProtectedRoute>
    </AppLayout>
  );
}
