import { OrderPagination } from '@/components/orders/OrderPagination';
import { Button } from '@/components/ui/button';
import { FormSelect } from '@/components/ui/form-field';
import { ORDER_STATUSES, type OrderStatus, type OrdersPaginationMeta } from '@/features/orders/types';

interface SellerOrderFiltersProps {
  status: '' | OrderStatus;
  meta?: OrdersPaginationMeta;
  disabled?: boolean;
  isFetching?: boolean;
  onChange: (status: '' | OrderStatus) => void;
  onReset: () => void;
  onPageChange: (page: number) => void;
}

export function SellerOrderFilters({
  status,
  meta,
  disabled = false,
  isFetching = false,
  onChange,
  onReset,
  onPageChange,
}: SellerOrderFiltersProps) {
  return (
    <section aria-labelledby="filter-pesanan-masuk" className="rounded-card border border-line bg-surface p-4 motion-safe:transition-colors hover:border-brand">
      <h2 id="filter-pesanan-masuk" className="sr-only">
        Filter pesanan masuk
      </h2>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,14rem)_auto] sm:items-end sm:justify-start">
        <FormSelect
          id="seller-orders-status"
          label="Status"
          value={status}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value as '' | OrderStatus)}
        >
          <option value="">Semua status</option>
          {ORDER_STATUSES.map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </FormSelect>
        <Button variant="secondary" disabled={disabled} onClick={onReset}>
          Reset
        </Button>
      </div>

      {meta ? (
        <div className="mt-4">
          <OrderPagination
            meta={meta}
            onPageChange={onPageChange}
            disabled={disabled}
            isFetching={isFetching}
          />
        </div>
      ) : null}
    </section>
  );
}
