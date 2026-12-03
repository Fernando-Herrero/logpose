import { Box, Heading, TabNav } from '@radix-ui/themes';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import type { PropsWithChildren } from 'react';

const ADMIN_TABS = [
  { href: '/dashboard/admin', labelKey: 'admin.users.title' },
  { href: '/dashboard/admin/messages', labelKey: 'admin.messages.title' },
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

      <TabNav.Root aria-label={t('dashboard.pages.admin.title')} mb="4">
        {ADMIN_TABS.map(({ href, labelKey }) => (
          <TabNav.Link key={href} asChild active={pathname === href}>
            <Link href={href}>{t(labelKey)}</Link>
          </TabNav.Link>
        ))}
      </TabNav.Root>

      {children}
    </Box>
  );
}
