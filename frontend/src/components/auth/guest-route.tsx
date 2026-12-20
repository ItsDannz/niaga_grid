import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/router';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { LoadingPanel } from '@/components/ui/skeleton';
import { workspacePathFor } from '@/features/auth/paths';
import { useAuth } from '@/lib/auth';

export function GuestRoute({ children }: { children: ReactNode }) {
  const router = useRouter();
  const { status, user, retrySession } = useAuth();
  const target = status === 'authenticated' && user ? workspacePathFor(user.role) : null;

  useEffect(() => {
    if (target) void router.replace(target);
  }, [target, router]);

  if (status === 'loading') return <LoadingPanel label="Memuat sesi Anda..." />;
  if (target) return <LoadingPanel label="Mengalihkan ke ruang kerja Anda..." />;

  return (
    <>
      {status === 'error' ? (
        <Alert
          className="mb-6"
          title="Sesi tidak dapat diperiksa"
          action={
            <Button variant="secondary" onClick={retrySession}>
              Coba Lagi
            </Button>
          }
        >
          Periksa koneksi internet Anda, lalu coba lagi.
        </Alert>
      ) : null}
      {children}
    </>
  );
}
