import type { GetServerSideProps } from 'next';
import { useRouter } from 'next/router';

import { withDashboardLayout } from '@/features/dashboard/with-dashboard-layout';
import PostPageContent from '@/features/posts/post.page-content';
import { getDashboardPageProps } from '@/integrations/auth/server';

function DashboardPostPage() {
  const router = useRouter();

  return <PostPageContent postId={String(router.query.id)} />;
}

export const getServerSideProps: GetServerSideProps = getDashboardPageProps;

export default withDashboardLayout(DashboardPostPage);
