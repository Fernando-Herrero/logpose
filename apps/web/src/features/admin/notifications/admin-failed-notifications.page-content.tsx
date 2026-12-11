import { Heading } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { Suspense, useRef } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import {
  AdminFailedNotificationList,
  AdminFailedNotificationListSkeleton,
} from '@/features/admin/notifications/ui/admin-failed-notification-list.component';
import { AdminLayout } from '@/features/admin/ui/admin-layout.component';

export default function AdminFailedNotificationsPageContent() {
  const { t } = useTranslation();
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <AdminLayout>
      <section aria-labelledby="admin-failed-notifications-title">
        <Heading
          ref={titleRef}
          as="h2"
          tabIndex={-1}
          id="admin-failed-notifications-title"
          size="4"
          mb="3"
          className="text-highlight"
        >
          {t('admin.notifications.title')}
        </Heading>

        <ErrorBoundary FallbackComponent={QueryErrorFallback}>
          <Suspense fallback={<AdminFailedNotificationListSkeleton />}>
            <AdminFailedNotificationList
              focusTitle={() =>
                titleRef.current?.focus({ preventScroll: true })
              }
            />
          </Suspense>
        </ErrorBoundary>
      </section>
    </AdminLayout>
  );
}
