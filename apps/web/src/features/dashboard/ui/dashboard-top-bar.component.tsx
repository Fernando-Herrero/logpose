import { Flex, Text } from '@radix-ui/themes';

import { DashboardAccountMenu } from '@/features/dashboard/ui/dashboard-account-menu.component';
import { DashboardNotificationsButton } from '@/features/dashboard/ui/dashboard-notifications-button.component';
import { DashboardSearchBar } from '@/features/dashboard/ui/dashboard-search-bar.component';

type DashboardTopBarProps = {
  sectionLabel: string;
};

export function DashboardTopBar({ sectionLabel }: DashboardTopBarProps) {
  return (
    <Flex
      asChild
      align="center"
      justify={{ initial: 'end', md: 'between' }}
      px="4"
      className="border-highlight/15 bg-deep h-14 shrink-0 border-b backdrop-blur-md"
    >
      <header>
        <Text
          size="2"
          weight="medium"
          className="text-foreground/90 hidden md:block"
        >
          LogPose / {sectionLabel}
        </Text>

        <Flex align="center" gap="3">
          <DashboardSearchBar />

          <DashboardNotificationsButton />

          <DashboardAccountMenu />
        </Flex>
      </header>
    </Flex>
  );
}
