import type { Role } from '@/features/auth/types';
import { cn } from '@/lib/cn';

const OPTIONS: { value: Role; title: string; description: string }[] = [
  { value: 'CUSTOMER', title: 'Pembeli (CUSTOMER)', description: 'Belanja produk dan kelola pesanan.' },
  { value: 'SELLER', title: 'Penjual (SELLER)', description: 'Kelola katalog produk, stok, dan pesanan masuk.' },
];

interface RoleSelectorProps {
  value: Role;
  onChange: (role: Role) => void;
  onBlur?: () => void;
  error?: string;
  name?: string;
}

export function RoleSelector({ value, onChange, onBlur, error, name = 'role' }: RoleSelectorProps) {
  const errorId = `${name}-error`;

  return (
    <fieldset className="space-y-2" aria-describedby={error ? errorId : undefined}>
      <legend className="font-display text-sm font-medium tracking-tight text-ink-soft">
        Pilih peran akun{' '}
        <span aria-hidden="true" className="text-danger">
          *
        </span>
        <span className="sr-only">(wajib diisi)</span>
      </legend>
      <div className="grid gap-4 sm:grid-cols-2">
        {OPTIONS.map((option) => {
          const checked = option.value === value;
          return (
            <label
              key={option.value}
              className={cn(
                'flex cursor-pointer gap-3 rounded-card border p-5 motion-safe:transition-colors',
                'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-focus has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-canvas',
                checked ? 'border-brand bg-subtle' : 'border-line bg-surface hover:border-brand',
              )}
            >
              <input
                type="radio"
                name={name}
                value={option.value}
                checked={checked}
                onChange={() => onChange(option.value)}
                onBlur={onBlur}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-2',
                  checked ? 'border-brand' : 'border-field',
                )}
              >
                {checked ? <span className="size-2 rounded-full bg-brand" /> : null}
              </span>
              <span className="min-w-0">
                <span className="block font-display text-base font-medium tracking-tight text-ink">{option.title}</span>
                <span className="mt-1.5 block text-sm leading-relaxed text-ink-soft">{option.description}</span>
              </span>
            </label>
          );
        })}
      </div>
      {error ? (
        <p id={errorId} className="text-sm font-medium text-danger">
          {error}
        </p>
      ) : null}
    </fieldset>
  );
}
