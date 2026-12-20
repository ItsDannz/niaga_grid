import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { focusRing } from './styles';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'dangerSolid' | 'ghost';

const VARIANTS: Record<ButtonVariant, string> = {

  primary: 'bg-brand text-espresso-ink enabled:hover:bg-brand-hover',

  secondary: 'border border-line bg-canvas text-ink enabled:hover:bg-subtle',

  danger: 'border border-danger bg-canvas text-danger enabled:hover:bg-subtle enabled:hover:text-ink',

  dangerSolid: 'border border-danger bg-danger text-espresso-ink enabled:hover:bg-danger/90',
  ghost: 'text-ink-soft enabled:hover:bg-subtle enabled:hover:text-ink',
};

export function buttonClasses(variant: ButtonVariant = 'primary', className?: string): string {
  return cn(
    'inline-flex min-h-11 items-center justify-center gap-2 rounded-control px-4 py-2 font-body text-sm font-medium sm:min-h-10 sm:px-5',
    'motion-safe:transition-colors enabled:active:brightness-90',
    'disabled:cursor-not-allowed disabled:border-subtle disabled:bg-subtle disabled:text-ink-muted',
    focusRing,
    VARIANTS[variant],
    className,
  );
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  loading?: boolean;
  loadingLabel?: string;
}

export function Button({
  variant = 'primary',
  loading = false,
  loadingLabel = 'Memproses...',
  disabled,
  type = 'button',
  className,
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} disabled={disabled || loading} className={buttonClasses(variant, className)} {...props}>
      {loading ? (
        <>
          <span
            aria-hidden="true"
            className="size-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin"
          />
          {loadingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}
