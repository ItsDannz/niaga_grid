import type { ReactNode } from 'react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { ProductSummary } from '@/features/products/types';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  products?: ProductSummary[];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  errorMessage?: string;
  emptyMessage?: string;
  emptyAction?: ReactNode;
  skeletonCount?: number;
}

const GRID_CLASS = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4';

function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-card bg-surface">
      <Skeleton className="aspect-[4/3] w-full rounded-card" />
      <div className="space-y-3 px-1 pt-3">
        <Skeleton className="h-3 w-1/3 rounded-badge" />
        <Skeleton className="h-4 w-4/5 rounded-badge" />
        <Skeleton className="h-5 w-1/2 rounded-badge" />
      </div>
    </div>
  );
}

function EmptyState({ message, action }: { message: string; action?: ReactNode }) {
  return (
    <div className="rounded-card border border-dashed border-line bg-subtle p-8 text-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="mx-auto size-10 text-ink-muted"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 7h16v12H4z" />
        <path d="M4 10h16M9 14h6" />
      </svg>
      <p className="mx-auto mt-4 max-w-md text-sm text-ink-soft">{message}</p>
      {action ? <div className="mt-4 flex justify-center">{action}</div> : null}
    </div>
  );
}

export function ProductGrid({
  products,
  isLoading,
  isError,
  onRetry,
  errorMessage,
  emptyMessage,
  emptyAction,
  skeletonCount = 8,
}: ProductGridProps) {
  if (isLoading) {
    return (
      <div role="status" aria-busy="true">
        <span className="sr-only">Memuat produk...</span>
        <div className={GRID_CLASS} aria-hidden="true">
          {Array.from({ length: skeletonCount }, (_, index) => (
            <CardSkeleton key={index} />
          ))}
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <Alert
        title="Produk tidak dapat dimuat"
        action={
          onRetry ? (
            <Button variant="secondary" onClick={onRetry}>
              Coba Lagi
            </Button>
          ) : null
        }
      >
        {errorMessage ?? 'Periksa koneksi internet Anda, lalu coba lagi.'}
      </Alert>
    );
  }

  if (!products || products.length === 0) {
    return (
      <EmptyState
        message={emptyMessage ?? 'Belum ada produk yang cocok. Coba ubah kata kunci atau filter.'}
        action={emptyAction}
      />
    );
  }

  return (
    <ul className={GRID_CLASS} role="list">
      {products.map((product) => (
        <li key={product.id}>
          <ProductCard product={product} />
        </li>
      ))}
    </ul>
  );
}
