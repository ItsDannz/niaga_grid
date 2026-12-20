import { cn } from '@/lib/cn';
import { focusRing } from '@/components/ui/styles';
import { TREND_RANGES, type TrendRange } from '@/features/dashboard/types';

const LABELS: Record<TrendRange, string> = {
  day: 'Hari',
  week: 'Minggu',
  month: 'Bulan',
};

interface RangeSwitcherProps {
  value: TrendRange;
  onChange: (range: TrendRange) => void;
  disabled?: boolean;
}

export function RangeSwitcher({ value, onChange, disabled = false }: RangeSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="Pilih rentang tren penjualan"
      className="inline-flex rounded-control border border-line bg-subtle p-1"
    >
      {TREND_RANGES.map((range) => {
        const active = range === value;
        return (
          <button
            key={range}
            type="button"
            aria-pressed={active}
            disabled={disabled}
            onClick={() => onChange(range)}
            className={cn(
              'min-h-9 rounded-badge px-3 font-display text-xs font-medium tracking-tight motion-safe:transition-colors disabled:cursor-not-allowed disabled:opacity-60',
              active ? 'bg-brand text-espresso-ink' : 'text-ink-soft enabled:hover:bg-surface enabled:hover:text-ink',
              focusRing,
            )}
          >
            {LABELS[range]}
          </button>
        );
      })}
    </div>
  );
}
