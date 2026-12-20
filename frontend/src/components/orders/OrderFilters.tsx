import { Button } from '@/components/ui/button';
import { FormField, FormSelect } from '@/components/ui/form-field';
import { ORDER_STATUSES, type OrderStatus } from '@/features/orders/types';

export interface OrderFilterValues {
  status: '' | OrderStatus;
  startDate: string;
  endDate: string;
}

export const EMPTY_ORDER_FILTERS: OrderFilterValues = { status: '', startDate: '', endDate: '' };

interface OrderFiltersProps {
  value: OrderFilterValues;
  disabled?: boolean;
  onChange: (patch: Partial<OrderFilterValues>) => void;
  onReset: () => void;
}

export function OrderFilters({ value, disabled = false, onChange, onReset }: OrderFiltersProps) {
  return (
    <section aria-labelledby="filter-pesanan" className="rounded-card border border-line bg-surface p-4 motion-safe:transition-colors hover:border-brand">
      <h2 id="filter-pesanan" className="sr-only">
        Filter pesanan
      </h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,12rem)_minmax(0,1fr)_minmax(0,1fr)_auto] lg:items-end">
        <FormSelect
          id="orders-status"
          label="Status"
          value={value.status}
          disabled={disabled}
          onChange={(event) => onChange({ status: event.target.value as OrderFilterValues['status'] })}
        >
          <option value="">Semua</option>
          {ORDER_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </FormSelect>

        <FormField
          id="orders-start-date"
          label="Dari"
          type="date"
          value={value.startDate}
          max={value.endDate || undefined}
          disabled={disabled}
          onChange={(event) => onChange({ startDate: event.target.value })}
        />

        <FormField
          id="orders-end-date"
          label="Sampai"
          type="date"
          value={value.endDate}
          min={value.startDate || undefined}
          disabled={disabled}
          onChange={(event) => onChange({ endDate: event.target.value })}
        />

        <Button variant="secondary" disabled={disabled} onClick={onReset}>
          Reset
        </Button>
      </div>
    </section>
  );
}
