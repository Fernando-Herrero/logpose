import { IconButton } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';

import { Icon } from '@/components/icons/icon';
import { useAuthSession } from '@/features/auth/api/use-auth';
import { getDashboardNavItems } from '@/features/dashboard/dashboard-navigation';

export function DashboardNavBar({ activeTab }: { activeTab: string }) {
  const { t } = useTranslation();
  const { isAdmin } = useAuthSession();
  const navItems = getDashboardNavItems(isAdmin);
  const activeIndex = navItems.findIndex(item => item.id === activeTab);

  return (
    <nav
      aria-label={t('dashboard.nav.label')}
      className="flex shrink-0 justify-center px-4 pt-2 pb-4 md:hidden"
    >
      <div className="border-highlight/15 bg-deep relative rounded-full border p-1 shadow-lg">
        {activeIndex >= 0 && (
          <div
            aria-hidden
            className="absolute inset-1 overflow-hidden rounded-full"
          >
            <div
              className="h-full rounded-lg bg-(--orange-a3) ease-[cubic-bezier(0.34,1.3,0.64,1)] motion-safe:transition-transform motion-safe:duration-400"
              style={{
                width: `${100 / navItems.length}%`,
                transform: `translateX(${activeIndex * 100}%)`,
              }}
            />
          </div>
        )}

        <ul className="relative m-0 flex list-none p-0">
          {navItems.map(item => {
            const active = activeTab === item.id;
            const NavIcon = Icon[item.icon];

            return (
              <li key={item.id} className="group">
                <IconButton
                  asChild
                  variant="ghost"
                  color={active ? 'orange' : 'gray'}
                  highContrast={active}
                  aria-label={t(item.labelKey)}
                  className="m-0! box-border h-11 w-12 rounded-lg p-0 group-first:rounded-l-full group-last:rounded-r-full"
                >
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                  >
                    <NavIcon
                      className={`motion-safe:transition-transform ${active ? 'scale-115' : ''}`}
                    />
                  </Link>
                </IconButton>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}
