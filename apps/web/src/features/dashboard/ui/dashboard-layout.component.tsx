import { Box, Flex } from '@radix-ui/themes';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import type { PropsWithChildren } from 'react';

import { SkipLink } from '@/components/skip-link/skip-link.component';
import { AccountNoticesDialog } from '@/features/auth/ui/account-notices-dialog.component';
import {
  getDashboardActiveTab,
  getDashboardSectionLabelKey,
} from '@/features/dashboard/dashboard-navigation';
import { DashboardAuthGate } from '@/features/dashboard/ui/dashboard-auth-gate.component';
import { DashboardNavBar } from '@/features/dashboard/ui/dashboard-nav-bar.component';
import { DashboardNavSidebar } from '@/features/dashboard/ui/dashboard-nav-sidebar.component';
import { DashboardTopBar } from '@/features/dashboard/ui/dashboard-top-bar.component';

export function DashboardLayout({ children }: PropsWithChildren) {
  const router = useRouter();
  const { t } = useTranslation();

  const activeTab = getDashboardActiveTab(router.pathname);
  const sectionLabel = t(getDashboardSectionLabelKey(router.pathname));

  return (
    <DashboardAuthGate>
      <Head>
        <title>{`${sectionLabel} · LogPose`}</title>
      </Head>
      <SkipLink />
      <Flex direction="row" className="bg-page h-dvh min-h-0">
        <Box className="hidden shrink-0 md:block">
          <DashboardNavSidebar activeTab={activeTab} />
        </Box>

        <Flex direction="column" className="min-w-0 flex-1 overflow-hidden">
          <DashboardTopBar sectionLabel={sectionLabel} />
          <Box
            asChild
            className="min-h-0 flex-1 overflow-auto px-4 py-6 md:p-6"
          >
            <main id="main" tabIndex={-1}>
              {children}
            </main>
          </Box>
          <DashboardNavBar activeTab={activeTab} />
        </Flex>
      </Flex>
      <AccountNoticesDialog />
    </DashboardAuthGate>
  );
}
