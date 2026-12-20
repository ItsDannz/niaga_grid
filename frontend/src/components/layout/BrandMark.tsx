import { cn } from '@/lib/cn';

const COORDS = [6, 12, 18];

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn('size-6 shrink-0', className)}
      fill="currentColor"
    >
      {COORDS.flatMap((cy) =>
        COORDS.map((cx) => <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={2.2} />),
      )}
    </svg>
  );
}
