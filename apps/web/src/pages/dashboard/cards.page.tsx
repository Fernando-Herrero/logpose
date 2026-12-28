import type { GetServerSideProps } from 'next';

import CardsPageContent from '@/features/cards/cards.page-content';
import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import { getDashboardPageProps } from '@/integrations/auth/server';

function DashboardCardsPage() {
  return <CardsPageContent />;
}

export const getServerSideProps: GetServerSideProps = context =>
  getDashboardPageProps(context, ['cards']);

export default withDashboardLayout(DashboardCardsPage);
