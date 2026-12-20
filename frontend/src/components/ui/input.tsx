import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { focusRing } from './styles';

interface InputProps extends ComponentProps<'input'> {
  invalid?: boolean;
}

export function Input({ invalid = false, className, ...props }: InputProps) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(
        'min-h-11 w-full rounded-input border bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted sm:min-h-10',
        'motion-safe:transition-colors disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-60',
        invalid ? 'border-danger focus-visible:border-danger' : 'border-field focus-visible:border-brand',
        focusRing,
        className,
      )}
      {...props}
    />
  );
}
