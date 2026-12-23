import type { GetServerSideProps } from 'next';

import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import SearchPageContent from '@/features/search/search.page-content';
import { getDashboardPageProps } from '@/integrations/auth/server';

function DashboardSearchPage() {
  return <SearchPageContent />;
}

export const getServerSideProps: GetServerSideProps = getDashboardPageProps;

export default withDashboardLayout(DashboardSearchPage);
