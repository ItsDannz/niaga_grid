import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type AlertVariant = 'error' | 'info' | 'success';

const VARIANTS: Record<AlertVariant, { box: string; icon: string; path: string }> = {
  error: { box: 'border-line bg-canvas text-ink', icon: 'text-danger', path: 'M12 7.5v5.5M12 16.5h.01' },
  info: { box: 'border-line bg-canvas text-ink', icon: 'text-customer', path: 'M12 11v5.5M12 7.5h.01' },
  success: { box: 'border-line bg-canvas text-ink', icon: 'text-success', path: 'm8.5 12.5 2.5 2.5 4.5-5' },
};

interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  action?: ReactNode;
  children?: ReactNode;
  className?: string;
}

export function Alert({ variant = 'error', title, action, children, className }: AlertProps) {
  const style = VARIANTS[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn('flex gap-3 rounded-card border px-4 py-3 text-sm', style.box, className)}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className={cn('mt-0.5 size-5 shrink-0', style.icon)}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="9" />
        <path d={style.path} />
      </svg>
      <div className="min-w-0 flex-1 space-y-2">
        {title ? <p className="font-display text-base font-semibold tracking-tight text-ink">{title}</p> : null}
        {children ? <div className="leading-relaxed text-ink-soft">{children}</div> : null}
        {action}
      </div>
    </div>
  );
}
