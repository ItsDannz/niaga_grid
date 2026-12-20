import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

interface LabelProps extends ComponentProps<'label'> {
  required?: boolean;
}

export function Label({ required = false, className, children, ...props }: LabelProps) {
  return (
    <label
      className={cn('font-body text-sm font-medium text-ink-soft', className)}
      {...props}
    >
      {children}
      {required ? (
        <>
          <span aria-hidden="true" className="ml-0.5 text-danger">
            *
          </span>
          <span className="sr-only"> (wajib diisi)</span>
        </>
      ) : null}
    </label>
  );
}
