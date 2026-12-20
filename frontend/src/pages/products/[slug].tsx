import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { AppLayout } from '@/components/layout/AppLayout';
import { AddToCartButton } from '@/components/cart/AddToCartButton';
import { ChatSellerButton } from '@/components/chat/ChatSellerButton';
import { ImageGallery } from '@/components/products/ImageGallery';
import { ProductReviews } from '@/components/products/ProductReviews';
import { RelatedProducts } from '@/components/products/RelatedProducts';
import { WishlistButton } from '@/components/products/WishlistButton';
import { SellerAvatar } from '@/components/sellers/SellerAvatar';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonClasses } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { focusRing } from '@/components/ui/styles';
import { formatRupiah, stockLabel, stockTone } from '@/features/products/format';
import { useProductDetail } from '@/features/products/queries';
import { ApiError } from '@/lib/api';
import { cn } from '@/lib/cn';

function formatDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="mt-0.5 size-5 shrink-0 text-ink"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

const TRUST_POINTS = [
  'Stok dan harga diperbarui langsung oleh penjual.',
  'Total belanja dihitung otomatis oleh server saat checkout.',
  'Status pesanan dapat dipantau dari diproses hingga diterima.',
];

function DetailSkeleton() {
  return (
    <div role="status" aria-busy="true" className="space-y-4">
      <span className="sr-only">Memuat detail produk...</span>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="space-y-3">
          <Skeleton className="aspect-[4/3] w-full rounded-card" />
          <div className="flex gap-2" aria-hidden="true">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="size-16 rounded-input" />
            ))}
          </div>
        </div>
        <div className="space-y-4">
          <Skeleton className="h-8 w-4/5 rounded-badge" />
          <Skeleton className="h-6 w-1/2 rounded-badge" />
          <Skeleton className="h-4 w-full rounded-badge" />
          <Skeleton className="h-4 w-5/6 rounded-badge" />
          <Skeleton className="h-4 w-3/4 rounded-badge" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetailPage() {
  const router = useRouter();
  const slug = typeof router.query.slug === 'string' ? router.query.slug : undefined;
  const productQuery = useProductDetail(slug);
  const product = productQuery.data;
  const notFound = productQuery.error instanceof ApiError && productQuery.error.statusCode === 404;

  const categoryHref = product ? `/catalog?category=${encodeURIComponent(product.category.slug)}` : '/catalog';

  const infoRows = product
    ? [
        { label: 'Kategori', value: product.category.name },
        { label: 'SKU', value: product.sku, mono: true },
        { label: 'Harga', value: formatRupiah(product.price) },
        { label: 'Stok tersedia', value: `${product.stock} unit` },
        { label: 'Ketersediaan', value: product.stock > 0 ? 'Tersedia' : 'Stok habis' },
        { label: 'Terjual', value: `${product.soldCount} produk` },
        {
          label: 'Dikirim dari',
          value:
            [product.seller?.storeCity, product.seller?.storeProvince].filter(Boolean).join(', ') ||
            'Belum diatur penjual',
        },
        { label: 'Estimasi pengiriman', value: '1–7 hari kerja, dihitung saat checkout' },
        { label: 'Ditambahkan', value: formatDate(product.createdAt) },
        { label: 'Terakhir diperbarui', value: formatDate(product.updatedAt) },
      ]
    : [];

  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>{product ? `${product.name} | NiagaGrid` : 'Detail Produk | NiagaGrid'}</title>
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
          {product ? (
            <>
              <span aria-hidden="true" className="text-ink-muted">
                /
              </span>
              <Link href={categoryHref} className={cn('font-medium text-ink-soft hover:text-ink', focusRing)}>
                {product.category.name}
              </Link>
              <span aria-hidden="true" className="text-ink-muted">
                /
              </span>
              <span aria-current="page" className="line-clamp-1 text-ink-muted">
                {product.name}
              </span>
            </>
          ) : null}
        </nav>

        {!router.isReady || productQuery.isPending ? <DetailSkeleton /> : null}

        {productQuery.isError ? (
          <Alert
            title={notFound ? 'Produk tidak ditemukan.' : 'Produk tidak dapat dimuat'}
            action={
              <div className="flex flex-wrap gap-2">
                {!notFound ? (
                  <Button variant="secondary" onClick={() => void productQuery.refetch()}>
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
              ? 'Produk yang Anda cari tidak tersedia atau sudah dinonaktifkan.'
              : 'Periksa koneksi internet Anda, lalu coba lagi.'}
          </Alert>
        ) : null}

        {product ? (
          <div className="space-y-10">
            <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
              <ImageGallery images={product.images} productName={product.name} />

              <section aria-labelledby="detail-nama" className="space-y-6">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                      href={categoryHref}
                      className={cn(
                        'inline-flex rounded-badge bg-subtle px-2.5 py-1 font-body text-xs font-medium text-ink-soft hover:bg-sand hover:text-ink',
                        focusRing,
                      )}
                    >
                      {product.category.name}
                    </Link>
                    <WishlistButton productId={product.id} productName={product.name} showLabel compact />
                  </div>
                  <h1 id="detail-nama" className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                    {product.name}
                  </h1>
                  {product.seller ? (
                    <div className="flex flex-wrap items-center gap-2 text-sm text-ink-soft">
                      <SellerAvatar
                        name={product.seller.name}
                        avatar={product.seller.avatar}
                        className="size-8 border border-line text-xs"
                      />
                      <p>
                        Dijual oleh{' '}
                        <Link
                          href={`/sellers/${encodeURIComponent(product.seller.id)}`}
                          className={cn(
                            'font-semibold text-ink underline decoration-brand decoration-2 underline-offset-4 hover:text-ink-soft',
                            focusRing,
                          )}
                        >
                          {product.seller.name}
                        </Link>
                      </p>
                      <ChatSellerButton sellerId={product.seller.id} productId={product.id} />
                    </div>
                  ) : null}
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="font-body text-3xl font-semibold tabular-nums tracking-tight text-ink">
                      {formatRupiah(product.price)}
                    </p>
                    <Badge tone={stockTone(product.stock)}>{stockLabel(product.stock)}</Badge>
                  </div>
                </div>

                <AddToCartButton product={product} />

                <ul className="space-y-3 rounded-card bg-subtle p-5 text-sm leading-relaxed text-ink-soft">
                  {TRUST_POINTS.map((point) => (
                    <li key={point} className="flex gap-3">
                      <CheckIcon />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
              <section aria-labelledby="detail-deskripsi" className="rounded-card border border-line bg-surface p-6 sm:p-8">
                <h2 id="detail-deskripsi" className="font-display text-xl font-semibold tracking-tight text-ink">
                  Deskripsi Produk
                </h2>
                <p className="mt-4 whitespace-pre-line text-base leading-relaxed text-ink-soft">
                  {product.description || 'Belum ada deskripsi untuk produk ini.'}
                </p>
              </section>

              <section aria-labelledby="detail-informasi" className="rounded-card bg-subtle p-6 sm:p-8">
                <h2 id="detail-informasi" className="font-display text-xl font-semibold tracking-tight text-ink">
                  Informasi Produk
                </h2>
                <dl className="mt-4 divide-y divide-line text-sm">
                  {infoRows.map((row) => (
                    <div key={row.label} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
                      <dt className="text-ink-muted">{row.label}</dt>
                      <dd
                        className={cn(
                          'text-right font-medium text-ink',
                          row.mono && 'font-mono text-xs font-medium tabular-nums',
                        )}
                      >
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            </div>

            <ProductReviews slug={product.slug} />

            <RelatedProducts excludeId={product.id} />
          </div>
        ) : null}
      </div>
    </AppLayout>
  );
}
