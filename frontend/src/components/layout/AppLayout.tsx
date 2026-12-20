import type { ReactNode } from 'react';
import { focusRing } from '@/components/ui/styles';
import { cn } from '@/lib/cn';
import { Footer } from './Footer';
import { Navbar } from './Navbar';

type AppLayoutWidth = 'auth' | 'register' | 'workspace' | 'catalog' | 'detail' | 'form' | 'home';

interface AppLayoutProps {
  variant: 'auth' | 'workspace';
  width?: AppLayoutWidth;
  children: ReactNode;
}

const WIDTHS: Record<AppLayoutWidth, string> = {
  auth: 'max-w-md',
  register: 'max-w-2xl',
  workspace: 'max-w-[90rem]',
  catalog: 'max-w-[90rem]',
  detail: 'max-w-[90rem]',
  form: 'max-w-3xl',
  home: '',
};

export function AppLayout({ variant, width, children }: AppLayoutProps) {
  const resolvedWidth = width ?? (variant === 'auth' ? 'auth' : 'workspace');
  const fullWidth = resolvedWidth === 'home';
  const containerWidth = WIDTHS[resolvedWidth];

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <a
        href="#konten-utama"
        className={cn(
          'sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-control focus:bg-canvas focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-ink',
          focusRing,
        )}
      >
        Lewati ke konten utama
      </a>
      <Navbar />
      <main
        id="konten-utama"
        tabIndex={-1}
        className={cn(
          'flex-1 bg-canvas',
          fullWidth ? 'flex flex-col py-2' : 'min-h-[calc(100vh-4rem)] py-8',
        )}
      >
        {fullWidth ? (
          <div className="flex w-full flex-1 flex-col">{children}</div>
        ) : (
          <div className={cn('mx-auto w-full px-6 sm:px-10 lg:px-14', containerWidth)}>{children}</div>
        )}
      </main>
      <Footer />
    </div>
  );
}
