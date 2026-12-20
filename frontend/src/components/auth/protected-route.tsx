import { useEffect, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Alert } from '@/components/ui/alert';
import { buttonClasses, Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { LoadingPanel } from '@/components/ui/skeleton';
import { pageTitle } from '@/components/ui/styles';
import { workspacePathFor } from '@/features/auth/paths';
import type { Role } from '@/features/auth/types';
import { useAuth } from '@/lib/auth';

interface ProtectedRouteProps {
  allowedRoles?: Role[];
  children: ReactNode;
}

export function ProtectedRoute({ allowedRoles, children }: ProtectedRouteProps) {
  const router = useRouter();
  const { status, user, retrySession } = useAuth();
  const signedOut = status === 'unauthenticated';

  useEffect(() => {
    if (signedOut) void router.replace('/login');
  }, [signedOut, router]);

  if (status === 'loading') return <LoadingPanel label="Memuat sesi Anda..." />;
  if (status === 'error') {
    return (
      <Alert
        variant="error"
        title="Sesi tidak dapat diperiksa"
        action={
          <Button variant="secondary" onClick={retrySession}>
            Coba Lagi
          </Button>
        }
      >
        Periksa koneksi internet Anda, lalu coba lagi.
      </Alert>
    );
  }
  if (!user) return <LoadingPanel label="Mengalihkan ke halaman masuk..." />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <section aria-labelledby="akses-ditolak" className="mx-auto max-w-lg">
        <Card className="space-y-4">
          <h1 id="akses-ditolak" className={pageTitle}>
            Akses Ditolak (403)
          </h1>
          <p className="text-sm text-ink-soft sm:text-base">Akun Anda tidak memiliki izin untuk membuka halaman ini.</p>
          <p className="text-sm text-ink-soft">
            Halaman ini hanya dapat diakses oleh akun dengan peran {allowedRoles.join(' atau ')}. Akun Anda saat ini:{' '}
            {user.role}.
          </p>
          <Link href={workspacePathFor(user.role)} className={buttonClasses('primary', 'w-full sm:w-auto')}>
            Kembali ke Ruang Kerja Saya
          </Link>
        </Card>
      </section>
    );
  }
  return <>{children}</>;
}
