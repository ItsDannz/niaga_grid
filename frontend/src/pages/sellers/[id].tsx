import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { ChatSellerButton } from '@/components/chat/ChatSellerButton';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProductGrid } from '@/components/products/ProductGrid';
import { SellerAvatar } from '@/components/sellers/SellerAvatar';
import { Alert } from '@/components/ui/alert';
import { Button, buttonClasses } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { focusRing } from '@/components/ui/styles';
import { useSeller, useSellerProducts } from '@/features/sellers/queries';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';

function formatJoined(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' }).format(date);
}

function SellerSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-6">
      <span className="sr-only">Memuat toko penjual...</span>
      <Skeleton className="h-64 w-full rounded-hero" />
      <Skeleton className="h-64 w-full rounded-card" />
    </div>
  );
}

export default function SellerStorePage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : undefined;
  const seller = useSeller(id);
  const products = useSellerProducts(id);
  const notFound = seller.error instanceof ApiError && seller.error.statusCode === 404;

  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>{seller.data ? `${seller.data.name} | NiagaGrid` : 'Toko Penjual | NiagaGrid'}</title>
        <meta name="description" content="Lihat profil toko penjual dan produk-produk yang dijual di NiagaGrid." />
      </Head>

      <div className="space-y-8">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-sm">
          <Link
            href="/catalog"
            className={cn(
              'inline-flex items-center gap-1.5 font-medium text-ink-soft underline decoration-brand decoration-2 underline-offset-4 hover:text-ink',
              focusRing,
            )}
          >
            <span aria-hidden="true">←</span> Katalog
          </Link>
          <span aria-hidden="true" className="text-ink-muted">
            /
          </span>
          <span aria-current="page" className="text-ink-muted">
            {seller.data?.name ?? 'Toko Penjual'}
          </span>
        </nav>

        {!router.isReady || seller.isPending ? <SellerSkeleton /> : null}

        {seller.isError ? (
          <Alert
            title={notFound ? 'Toko penjual tidak ditemukan.' : 'Toko penjual tidak dapat dimuat'}
            action={
              <div className="flex flex-wrap gap-2">
                {!notFound ? (
                  <Button variant="secondary" onClick={() => void seller.refetch()}>
                    Coba Lagi
                  </Button>
                ) : null}
                <Link href="/catalog" className={buttonClasses('secondary')}>
                  Kembali ke Katalog
                </Link>
              </div>
            }
          >
            {notFound
              ? 'Toko yang Anda cari tidak tersedia atau sudah tidak aktif.'
              : 'Periksa koneksi internet Anda, lalu coba lagi.'}
          </Alert>
        ) : null}

        {seller.data ? (
          <>
            <section
              aria-labelledby="seller-store-name"
              className="rounded-hero bg-subtle p-6 sm:p-8 lg:p-10"
            >
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
                <SellerAvatar
                  name={seller.data.name}
                  avatar={seller.data.avatar}
                  className="size-16 text-xl sm:size-20 sm:text-2xl"
                />
                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <p className="font-body text-sm font-medium text-ink-muted">Toko Penjual</p>
                    <h1
                      id="seller-store-name"
                      className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl"
                    >
                      {seller.data.name}
                    </h1>
                  </div>
                  {seller.data.storeDescription ? (
                    <p className="max-w-2xl whitespace-pre-line text-sm leading-relaxed text-ink-soft sm:text-base">
                      {seller.data.storeDescription}
                    </p>
                  ) : (
                    <p className="text-sm text-ink-muted">Penjual ini belum menuliskan deskripsi toko.</p>
                  )}
                  <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
                    {seller.data.storeCity || seller.data.storeProvince ? (
                      <span>
                        {[seller.data.storeCity, seller.data.storeProvince].filter(Boolean).join(', ')}
                      </span>
                    ) : null}
                    {seller.data.storeAddress ? <span>{seller.data.storeAddress}</span> : null}
                    <span>Bergabung {formatJoined(seller.data.joinedAt)}</span>
                  </div>
                  <ChatSellerButton sellerId={seller.data.id} />
                </div>
              </div>

              <dl className="mt-8 grid gap-4 sm:grid-cols-3">
                <div className="rounded-card border border-line bg-canvas p-4">
                  <dt className="text-xs font-medium text-ink-muted">Rating Toko</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-ink">
                    {seller.data.rating.count > 0 ? seller.data.rating.average.toFixed(1) : '-'}
                    <span className="ml-1 text-sm font-normal text-ink-soft">
                      {seller.data.rating.count > 0 ? `/ 5 (${seller.data.rating.count} ulasan)` : '(belum ada ulasan)'}
                    </span>
                  </dd>
                </div>
                <div className="rounded-card border border-line bg-canvas p-4">
                  <dt className="text-xs font-medium text-ink-muted">Jumlah Produk</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-ink">
                    {seller.data.productCount}
                  </dd>
                </div>
                <div className="rounded-card border border-line bg-canvas p-4">
                  <dt className="text-xs font-medium text-ink-muted">Total Terjual</dt>
                  <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-ink">
                    {seller.data.soldCount}
                  </dd>
                </div>
              </dl>
            </section>

            <section aria-labelledby="seller-products" className="space-y-6">
              <div>
                <p className="font-body text-sm font-medium text-ink-muted">Etalase</p>
                <h2 id="seller-products" className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
                  Produk di Toko Ini
                </h2>
              </div>
              <ProductGrid
                products={products.data?.data}
                isLoading={products.isPending}
                isError={products.isError}
                onRetry={() => void products.refetch()}
                skeletonCount={8}
                emptyMessage="Toko ini belum memiliki produk aktif."
                emptyAction={
                  <Link href="/catalog" className={buttonClasses('secondary')}>
                    Jelajahi Katalog
                  </Link>
                }
              />
            </section>
          </>
        ) : null}
      </div>
    </AppLayout>
  );
}
