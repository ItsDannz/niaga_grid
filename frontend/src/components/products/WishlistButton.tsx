import { focusRing } from '@/components/ui/styles';
import { useWishlistToggle } from '@/features/wishlist/use-wishlist-toggle';
import { cn } from '@/lib/cn';

interface WishlistButtonProps {
  productId: string;
  productName: string;
  className?: string;
  showLabel?: boolean;
  compact?: boolean;
}

function HeartIcon({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={className ?? 'size-5'}
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 20.5s-7.5-4.4-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.8-7.5 10.2-7.5 10.2Z" />
    </svg>
  );
}

export function WishlistButton({
  productId,
  productName,
  className,
  showLabel = false,
  compact = false,
}: WishlistButtonProps) {
  const { isWishlisted, pending, toggle } = useWishlistToggle(productId);
  const label = isWishlisted ? `Hapus ${productName} dari favorit` : `Tambah ${productName} ke favorit`;

  if (showLabel) {
    return (
      <button
        type="button"
        aria-pressed={isWishlisted}
        aria-label={label}
        disabled={pending}
        onClick={() => void toggle()}
        className={cn(
          compact
            ? 'inline-flex min-h-8 items-center justify-center gap-1.5 rounded-control border border-line bg-canvas px-3 py-1 font-body text-xs font-medium text-ink motion-safe:transition-colors enabled:hover:bg-subtle disabled:cursor-not-allowed disabled:text-ink-muted'
            : 'inline-flex min-h-11 items-center justify-center gap-2 rounded-control border border-line bg-canvas px-5 py-2 font-body text-sm font-medium text-ink motion-safe:transition-colors enabled:hover:bg-subtle disabled:cursor-not-allowed disabled:text-ink-muted sm:min-h-10',
          isWishlisted && 'border-brand bg-subtle',
          focusRing,
          className,
        )}
      >
        <HeartIcon
          filled={isWishlisted}
          className={cn(compact ? 'size-4' : 'size-5', isWishlisted && 'text-danger')}
        />
        {isWishlisted ? 'Tersimpan di Favorit' : 'Simpan ke Favorit'}
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={isWishlisted}
      aria-label={label}
      title={label}
      disabled={pending}
      onClick={() => void toggle()}
      className={cn(
        'inline-flex size-9 items-center justify-center rounded-full border border-line bg-canvas text-ink motion-safe:transition-colors enabled:hover:bg-subtle disabled:cursor-not-allowed disabled:text-ink-muted',
        isWishlisted && 'border-brand bg-subtle',
        focusRing,
        className,
      )}
    >
      <HeartIcon filled={isWishlisted} className={cn('size-5', isWishlisted && 'text-danger')} />
    </button>
  );
}
