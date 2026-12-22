import { Button, Callout, Flex } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

import { Icon } from '@/components/icons/icon';
import { useLogoutMutation } from '@/features/auth/api/use-auth';
import { useLocale } from '@/integrations/next-i18next/use-locale';

/** Recuerda al invitado cuándo se borra su cuenta y le lleva al registro. */
export function DashboardGuestNotice({ expiresAt }: { expiresAt: string }) {
  const { t } = useTranslation();
  const locale = useLocale();
  // Con la sesión de invitado abierta, `/register` devuelve al inicio.
  const logout = useLogoutMutation('/register');
  const date = new Date(expiresAt);

  return (
    <Callout.Root mb="5" variant="surface">
      <Callout.Icon>
        <Icon.Clock />
      </Callout.Icon>
      <Flex
        direction={{ initial: 'column', sm: 'row' }}
        justify="between"
        gap="3"
      >
        <Callout.Text>
          {t('dashboard.pages.home.guest_notice', {
            day: date.toLocaleDateString(locale, { weekday: 'long' }),
            time: date.toLocaleTimeString(locale, { timeStyle: 'short' }),
          })}
        </Callout.Text>
        <Button
          className="w-fit shrink-0"
          loading={logout.isPending}
          onClick={() => logout.mutate()}
        >
          {t('dashboard.pages.home.guest_register')}
        </Button>
      </Flex>
    </Callout.Root>
  );
}
