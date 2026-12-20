import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone =
  | 'neutral'
  | 'customer'
  | 'seller'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'indigo';

const TINTS: Record<BadgeTone, string> = {
  neutral: 'bg-status-neutral/10',
  customer: 'bg-customer/10',
  seller: 'bg-seller/10',
  success: 'bg-success/10',
  warning: 'bg-warning/10',
  danger: 'bg-danger/10',
  info: 'bg-customer/10',
  indigo: 'bg-status-indigo/10',
};

const DOTS: Record<BadgeTone, string> = {
  neutral: 'bg-status-neutral',
  customer: 'bg-customer',
  seller: 'bg-seller',
  success: 'bg-success',
  warning: 'bg-warning',
  danger: 'bg-danger',
  info: 'bg-customer',
  indigo: 'bg-status-indigo',
};

interface BadgeProps extends ComponentProps<'span'> {
  tone?: BadgeTone;

  background?: 'tint' | 'canvas';
}

export function Badge({ tone = 'neutral', background = 'tint', className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-badge px-2.5 py-1 font-body text-xs font-medium',
        background === 'canvas' ? 'bg-canvas text-ink' : cn(TINTS[tone], 'text-ink-soft'),
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', DOTS[tone])} />
      {children}
    </span>
  );
}
