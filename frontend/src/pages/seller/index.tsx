import Head from 'next/head';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { AppLayout } from '@/components/layout/AppLayout';
import { RoleWorkspace } from '@/features/auth/role-workspace';

export default function SellerPage() {
  return (
    <AppLayout variant="workspace">
      <Head>
        <title>Ruang Kerja Penjual | NiagaGrid</title>
      </Head>
      <ProtectedRoute allowedRoles={['SELLER']}>
        <RoleWorkspace role="SELLER" />
      </ProtectedRoute>
    </AppLayout>
  );
}
