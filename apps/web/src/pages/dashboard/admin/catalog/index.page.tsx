import type { GetServerSideProps } from 'next';

import AdminCatalogPageContent from '@/features/admin/catalog/admin-catalog.page-content';
import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import { getAdminDashboardPageProps } from '@/integrations/auth/server';

function AdminCatalogPage() {
  return <AdminCatalogPageContent />;
}

export const getServerSideProps: GetServerSideProps = context =>
  getAdminDashboardPageProps(context, ['serie']);

export default withDashboardLayout(AdminCatalogPage);
