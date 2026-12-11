import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';

import AdminUserPageContent from '@/features/admin/users/admin-user.page-content';
import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import { getAdminDashboardPageProps } from '@/integrations/auth/server';

function AdminUserPage() {
  const router = useRouter();

  return <AdminUserPageContent userId={String(router.query.id)} />;
}

export const getServerSideProps: GetServerSideProps =
  getAdminDashboardPageProps;

export default withDashboardLayout(AdminUserPage);
