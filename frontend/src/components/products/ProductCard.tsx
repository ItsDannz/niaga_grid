import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { focusRing } from '@/components/ui/styles';
import { formatRupiah, stockLabel, stockTone } from '@/features/products/format';
import type { ProductSummary } from '@/features/products/types';
import { cn } from '@/lib/cn';
import { ProductImage } from './ProductImage';
import { WishlistButton } from './WishlistButton';

export function ProductCard({ product }: { product: ProductSummary }) {
  const tone = stockTone(product.stock);

  return (
    <div className="group relative flex h-full flex-col">
      <Link
        href={`/products/${product.slug}`}
        className={cn('flex h-full flex-col gap-3', focusRing)}
      >
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-card bg-subtle">
          <ProductImage
            src={product.thumbnail}
            alt={product.name}
            sizes="(min-width: 1280px) 25vw, (min-width: 640px) 50vw, 100vw"
            className="h-full w-full object-cover motion-safe:transition-transform motion-safe:duration-200 group-hover:scale-[1.03]"
          />
          <Badge tone={tone} background="canvas" className="absolute left-3 top-3 shadow-none">
            {stockLabel(product.stock)}
          </Badge>
        </div>
        <div className="flex flex-1 flex-col gap-1.5 px-1">
          <div className="flex items-center justify-between gap-2">
            <span className="truncate font-body text-xs font-medium text-ink-muted">{product.category.name}</span>
            <span className="shrink-0 font-body text-xs tabular-nums text-ink-muted">
              {product.soldCount} terjual
            </span>
          </div>
          <h3 className="line-clamp-2 font-display text-base font-medium leading-snug tracking-tight text-ink motion-safe:transition-colors group-hover:underline group-hover:decoration-brand group-hover:underline-offset-4">
            {product.name}
          </h3>
          <p className="mt-auto font-body text-base font-semibold tabular-nums text-ink">{formatRupiah(product.price)}</p>
        </div>
      </Link>
      <WishlistButton productId={product.id} productName={product.name} className="absolute right-3 top-3 z-10" />
    </div>
  );
}
