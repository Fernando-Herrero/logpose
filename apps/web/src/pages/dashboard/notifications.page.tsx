import type { GetServerSideProps } from 'next';

import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import NotificationsPageContent from '@/features/notifications/notifications.page-content';
import { getDashboardPageProps } from '@/integrations/auth/server';

function DashboardNotificationsPage() {
  return <NotificationsPageContent />;
}

export const getServerSideProps: GetServerSideProps = getDashboardPageProps;

export default withDashboardLayout(DashboardNotificationsPage);
