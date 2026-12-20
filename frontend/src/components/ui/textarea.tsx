import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { focusRing } from './styles';

interface TextareaProps extends ComponentProps<'textarea'> {
  invalid?: boolean;
}

export function Textarea({ invalid = false, className, ...props }: TextareaProps) {
  return (
    <textarea
      aria-invalid={invalid || undefined}
      className={cn(
        'min-h-28 w-full rounded-input border bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted',
        'motion-safe:transition-colors disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-60',
        invalid ? 'border-danger focus-visible:border-danger' : 'border-field focus-visible:border-brand',
        focusRing,
        className,
      )}
      {...props}
    />
  );
}
