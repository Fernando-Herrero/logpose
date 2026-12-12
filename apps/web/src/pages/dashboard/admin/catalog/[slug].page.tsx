import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';

import AdminArcPageContent from '@/features/admin/catalog/admin-arc.page-content';
import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import { getAdminDashboardPageProps } from '@/integrations/auth/server';

function AdminArcPage() {
  const router = useRouter();

  return <AdminArcPageContent arcSlug={String(router.query.slug)} />;
}

export const getServerSideProps: GetServerSideProps = context =>
  getAdminDashboardPageProps(context, ['serie']);

export default withDashboardLayout(AdminArcPage);
