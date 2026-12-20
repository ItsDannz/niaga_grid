import Head from 'next/head';
import Link from 'next/link';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { ProductGrid } from '@/components/products/ProductGrid';
import { buttonClasses } from '@/components/ui/button';
import { useWishlist } from '@/features/wishlist/queries';

function WishlistContent() {
  const wishlist = useWishlist();

  return (
    <div className="space-y-6">
      <div>
        <p className="font-body text-sm font-medium text-ink-muted">Favorit</p>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-5xl">Produk Favorit Saya</h1>
        <p className="mt-2 text-sm text-ink-soft sm:text-base">
          Produk yang Anda simpan dengan ikon hati agar mudah ditemukan lagi.
        </p>
      </div>

      <ProductGrid
        products={wishlist.data?.data}
        isLoading={wishlist.isPending}
        isError={wishlist.isError}
        onRetry={() => void wishlist.refetch()}
        emptyMessage="Belum ada produk favorit. Tekan ikon hati pada produk untuk menyimpannya di sini."
        emptyAction={
          <Link href="/catalog" className={buttonClasses('primary')}>
            Jelajahi Katalog
          </Link>
        }
      />
    </div>
  );
}

export default function WishlistPage() {
  return (
    <AppLayout variant="workspace" width="catalog">
      <Head>
        <title>Favorit Saya | NiagaGrid</title>
        <meta name="description" content="Daftar produk favorit yang Anda simpan di NiagaGrid." />
      </Head>
      <ProtectedRoute>
        <WishlistContent />
      </ProtectedRoute>
    </AppLayout>
  );
}
