import type { GetServerSideProps } from 'next';

import AdminPageContent from '@/features/admin/users/admin-users.page-content';
import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import { getAdminDashboardPageProps } from '@/integrations/auth/server';

function AdminDashboardPage() {
  return <AdminPageContent />;
}

export const getServerSideProps: GetServerSideProps =
  getAdminDashboardPageProps;

export default withDashboardLayout(AdminDashboardPage);
