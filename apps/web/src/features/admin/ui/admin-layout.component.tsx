import { Badge, Box, Heading, TabNav } from '@radix-ui/themes';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import type { PropsWithChildren } from 'react';

import { useAdminFailedNotificationCount } from '@/features/admin/notifications/api/use-admin-failed-notifications';

function FailedCountBadge() {
  const { t } = useTranslation();
  const { data } = useAdminFailedNotificationCount();
  if (!data?.count) return null;

  return (
    <Badge color="red" radius="full" ml="2">
      <span aria-hidden>{data.count}</span>
      <span className="sr-only">
        {t('admin.notifications.tab_count', { count: data.count })}
      </span>
    </Badge>
  );
}

const ADMIN_TABS = [
  { href: '/dashboard/admin', labelKey: 'admin.users.title' },
  { href: '/dashboard/admin/messages', labelKey: 'admin.messages.title' },
  {
    href: '/dashboard/admin/notifications',
    labelKey: 'admin.notifications.tab',
    badge: FailedCountBadge,
  },
  { href: '/dashboard/admin/catalog', labelKey: 'admin.catalog.title' },
] as const;

export function AdminLayout({ children }: PropsWithChildren) {
  const { t } = useTranslation();
  const { pathname } = useRouter();

  return (
    <Box className="mx-auto max-w-3xl">
      <Heading
        as="h1"
        size="6"
        mb="4"
        className="font-one-piece text-highlight tracking-wide"
      >
        {t('dashboard.pages.admin.title')}
      </Heading>

      <TabNav.Root
        size={{ initial: '1', xs: '2' }}
        aria-label={t('dashboard.pages.admin.title')}
        mb="4"
      >
        {ADMIN_TABS.map(tab => (
          <TabNav.Link key={tab.href} asChild active={pathname === tab.href}>
            <Link href={tab.href}>
              {t(tab.labelKey)}
              {'badge' in tab ? <tab.badge /> : null}
            </Link>
          </TabNav.Link>
        ))}
      </TabNav.Root>

      {children}
    </Box>
  );
}
