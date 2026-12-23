import Link from 'next/link';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';

import { Icon } from '@/components/icons/icon';
import { DashboardNavButton } from '@/features/dashboard/ui/dashboard-nav-button.component';
import { useUnreadNotificationCount } from '@/features/notifications/api/use-notifications';

const HREF = '/dashboard/notifications';

export function DashboardNotificationsButton() {
  const router = useRouter();
  const { t } = useTranslation();
  const { data } = useUnreadNotificationCount();
  const count = data?.count ?? 0;
  const active = router.pathname.startsWith(HREF);

  return (
    <DashboardNavButton
      asChild
      active={active}
      aria-label={
        count > 0
          ? t('dashboard.topbar.notifications_unread', { count })
          : t('dashboard.nav.notifications')
      }
    >
      <Link
        href={HREF}
        aria-current={active ? 'page' : undefined}
        className="relative"
      >
        <Icon.Bell />
        {count > 0 ? (
          <span className="text-deep absolute -top-1 -right-1 min-w-4 rounded-full bg-(--orange-9) px-1 text-center text-[10px] leading-[16px] font-bold">
            {count > 99 ? '99+' : count}
          </span>
        ) : null}
      </Link>
    </DashboardNavButton>
  );
}
