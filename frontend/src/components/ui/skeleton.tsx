import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';
import { Card } from './card';

export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return <div aria-hidden="true" className={cn('bg-subtle motion-safe:animate-pulse', className)} {...props} />;
}

export function LoadingPanel({ label }: { label: string }) {
  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">{label}</span>
      <Card className="space-y-4">
        <Skeleton className="h-7 w-1/2 rounded-badge" />
        <Skeleton className="h-4 w-3/4 rounded-badge" />
        <Skeleton className="h-11 w-full rounded-control" />
      </Card>
    </div>
  );
}
