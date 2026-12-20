import { useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { toast } from 'sonner';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProductImage } from '@/components/products/ProductImage';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonClasses } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { CatalogPagination } from '@/components/products/CatalogPagination';
import { formatRupiah, stockTone } from '@/features/products/format';
import { productErrorMessage } from '@/features/products/messages';
import { useDeleteProduct, useSellerProducts } from '@/features/products/queries';
import type { SellerProductsQuery } from '@/features/products/types';

const DEFAULT_QUERY: SellerProductsQuery = { page: 1, limit: 10 };

function ListSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-3 rounded-card border border-line bg-surface p-4">
      <span className="sr-only">Memuat produk Anda...</span>
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="flex items-center gap-4" aria-hidden="true">
          <Skeleton className="size-12 rounded-input" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-1/3 rounded-badge" />
            <Skeleton className="h-3 w-1/4 rounded-badge" />
          </div>
          <Skeleton className="h-8 w-20 rounded-control" />
        </div>
      ))}
    </div>
  );
}

export default function SellerProductsPage() {
  const [query, setQuery] = useState<SellerProductsQuery>(DEFAULT_QUERY);
  const products = useSellerProducts(query);
  const remove = useDeleteProduct();
  const deletingId = remove.isPending ? remove.variables : undefined;
  const initialLoading = products.isPending && !products.data;

  function patch(next: Partial<SellerProductsQuery>) {
    setQuery((current) => ({ ...current, ...next, page: next.page ?? 1 }));
  }

  async function handleDelete(id: string) {
    if (!globalThis.confirm('Hapus produk ini? Seluruh gambar produk juga akan dihapus.')) return;
    try {
      await remove.mutateAsync(id);
      toast.success('Produk berhasil dihapus.');
    } catch (error) {
      toast.error(productErrorMessage(error, 'Produk gagal dihapus.'));
    }
  }

  const data = products.data?.data ?? [];

  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Produk Saya | NiagaGrid</title>
      </Head>

      <ProtectedRoute allowedRoles={['SELLER']}>
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-display text-xs font-medium tracking-tight text-seller">Area Penjual</p>
              <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Produk Saya</h1>
              <p className="mt-2 text-sm text-ink-soft sm:text-base">
                Kelola produk, stok, status tayang, dan gambar dalam satu tempat.
              </p>
            </div>
            <Link href="/seller/products/new" className={buttonClasses('primary')}>
              + Tambah Produk
            </Link>
          </div>

          <div className="space-y-4 rounded-card border border-line bg-surface p-4 motion-safe:transition-colors hover:border-brand sm:p-5">
            <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_12rem]">
              <div className="space-y-1.5">
                <Label htmlFor="seller-search">Cari produk</Label>
                <Input
                  id="seller-search"
                  type="search"
                  placeholder="Nama atau deskripsi..."
                  value={query.q ?? ''}
                  onChange={(event) => patch({ q: event.target.value || undefined })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="seller-status">Status</Label>
                <Select
                  id="seller-status"
                  value={query.isActive === undefined ? '' : String(query.isActive)}
                  onChange={(event) => {
                    const value = event.target.value;
                    patch({ isActive: value === '' ? undefined : value === 'true' });
                  }}
                >
                  <option value="">Semua status</option>
                  <option value="true">Aktif</option>
                  <option value="false">Nonaktif</option>
                </Select>
              </div>
            </div>
          </div>

          {initialLoading ? <ListSkeleton /> : null}

          {products.isError ? (
            <Alert
              title="Produk tidak dapat dimuat"
              action={
                <Button variant="secondary" onClick={() => void products.refetch()}>
                  Coba Lagi
                </Button>
              }
            >
              Periksa koneksi internet Anda, lalu coba lagi.
            </Alert>
          ) : null}

          {products.data && !products.isError && data.length === 0 ? (
            <div className="rounded-card border border-dashed border-line bg-surface p-8 text-center motion-safe:transition-colors hover:border-brand">
              <h2 className="font-display text-xl font-semibold tracking-tight text-ink">Belum ada produk</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-ink-soft">
                Belum ada produk. Mulai dengan menambahkan produk pertama Anda.
              </p>
              <Link href="/seller/products/new" className={buttonClasses('primary', 'mt-4')}>
                Tambah Produk
              </Link>
            </div>
          ) : null}

          {products.data && !products.isError && data.length > 0 ? (
            <div className="overflow-x-auto rounded-card border border-line bg-surface motion-safe:transition-colors hover:border-brand">
              <table className="w-full min-w-[760px] text-sm">
                <caption className="sr-only">Daftar produk milik Anda</caption>
                <thead className="border-b border-line bg-subtle text-left font-display text-xs font-medium tracking-tight text-ink-soft">
                  <tr>
                    <th scope="col" className="px-4 py-3">
                      Produk
                    </th>
                    <th scope="col" className="px-4 py-3">
                      ID
                    </th>
                    <th scope="col" className="px-4 py-3">
                      Harga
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
                  {data.map((product) => (
                    <tr key={product.id}>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <ProductImage
                            src={product.thumbnail}
                            alt={product.name}
                            className="size-12 shrink-0 rounded-input object-cover"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-medium text-ink">{product.name}</p>
                            <p className="truncate text-xs text-ink-muted">{product.category.name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="font-mono text-xs text-ink-soft">
                          {product.id.slice(0, 8)}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-body font-semibold tabular-nums text-ink">{formatRupiah(product.price)}</td>
                      <td className="px-4 py-3 tabular-nums">
                        <Badge tone={stockTone(product.stock)}>{product.stock}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={product.isActive ? 'success' : 'neutral'}>
                          {product.isActive ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <Link href={`/seller/products/${product.id}/edit`} className={buttonClasses('secondary')}>
                            Ubah
                          </Link>
                          <Button
                            variant="danger"
                            loading={deletingId === product.id}
                            loadingLabel="Menghapus..."
                            onClick={() => void handleDelete(product.id)}
                          >
                            Hapus
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}

          {products.data && !products.isError ? (
            <CatalogPagination
              meta={products.data.meta}
              onPageChange={(page) => patch({ page })}
              disabled={products.isFetching}
              isFetching={products.isFetching}
            />
          ) : null}
        </div>
      </ProtectedRoute>
    </AppLayout>
  );
}
