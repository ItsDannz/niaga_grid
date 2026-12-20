import { Skeleton } from '@/components/ui/skeleton';

interface MetricCardProps {
  label: string;
  value: string;
  hint?: string;
  loading?: boolean;
}

export function MetricCard({ label, value, hint = 'periode berjalan', loading = false }: MetricCardProps) {
  return (
    <div className="rounded-card bg-subtle p-4 sm:p-5">
      <h3 className="font-display text-xs font-medium tracking-tight text-ink-muted">{label}</h3>
      {loading ? (
        <div role="status" aria-busy="true">
          <span className="sr-only">Memuat {label}...</span>
          <Skeleton className="mt-2 h-8 w-2/3 rounded-badge" />
        </div>
      ) : (
        <p className="mt-2 font-display text-2xl font-semibold tabular-nums tracking-tight text-ink sm:text-3xl">
          {value}
        </p>
      )}
      <p className="mt-1 text-xs text-ink-muted">{hint}</p>
    </div>
  );
}
