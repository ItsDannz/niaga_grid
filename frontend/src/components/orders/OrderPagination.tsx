import { Button } from '@/components/ui/button';
import type { OrdersPaginationMeta } from '@/features/orders/types';

interface OrderPaginationProps {
  meta: OrdersPaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  isFetching?: boolean;
}

function pageWindow(page: number, totalPages: number): Array<number | 'gap-start' | 'gap-end'> {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, index) => index + 1);

  const pages: Array<number | 'gap-start' | 'gap-end'> = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) pages.push('gap-start');
  for (let current = start; current <= end; current += 1) pages.push(current);
  if (end < totalPages - 1) pages.push('gap-end');
  pages.push(totalPages);
  return pages;
}

export function OrderPagination({ meta, onPageChange, disabled = false, isFetching = false }: OrderPaginationProps) {
  if (meta.total === 0) return null;

  const start = (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  return (
    <nav
      aria-label="Navigasi halaman pesanan"
      className="flex flex-col gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-ink-soft" aria-live="polite">
        Menampilkan {start}–{end} dari {meta.total} pesanan
        {isFetching ? <span className="ml-2 text-xs text-ink-muted">Memperbarui...</span> : null}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          className="px-3"
          disabled={disabled || meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
        >
          Sebelumnya
        </Button>

        {pageWindow(meta.page, meta.totalPages).map((entry) =>
          typeof entry === 'number' ? (
            <Button
              key={entry}
              variant={entry === meta.page ? 'primary' : 'secondary'}
              className="min-w-10 px-3"
              aria-current={entry === meta.page ? 'page' : undefined}
              aria-label={`Halaman ${entry}`}
              disabled={disabled}
              onClick={() => onPageChange(entry)}
            >
              {entry}
            </Button>
          ) : (
            <span key={entry} aria-hidden="true" className="px-1 text-sm text-ink-muted">
              ...
            </span>
          ),
        )}

        <Button
          variant="secondary"
          className="px-3"
          disabled={disabled || meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
        >
          Berikutnya
        </Button>
      </div>
    </nav>
  );
}
