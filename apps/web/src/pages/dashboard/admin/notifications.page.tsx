import type { GetServerSideProps } from 'next';

import AdminFailedNotificationsPageContent from '@/features/admin/notifications/admin-failed-notifications.page-content';
import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import { getAdminDashboardPageProps } from '@/integrations/auth/server';

function AdminFailedNotificationsPage() {
  return <AdminFailedNotificationsPageContent />;
}

export const getServerSideProps: GetServerSideProps =
  getAdminDashboardPageProps;

export default withDashboardLayout(AdminFailedNotificationsPage);
