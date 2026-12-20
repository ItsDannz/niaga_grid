import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export function Card({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'rounded-card border border-line bg-surface p-6 motion-safe:transition-colors hover:border-brand',
        className,
      )}
      {...props}
    />
  );
}
