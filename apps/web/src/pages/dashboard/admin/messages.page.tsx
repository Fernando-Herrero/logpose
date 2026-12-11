import type { GetServerSideProps } from 'next';

import AdminMessagesPageContent from '@/features/admin/messages/admin-messages.page-content';
import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import { getAdminDashboardPageProps } from '@/integrations/auth/server';

function AdminMessagesPage() {
  return <AdminMessagesPageContent />;
}

export const getServerSideProps: GetServerSideProps =
  getAdminDashboardPageProps;

export default withDashboardLayout(AdminMessagesPage);
