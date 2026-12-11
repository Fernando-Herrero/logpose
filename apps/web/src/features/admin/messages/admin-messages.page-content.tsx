import { Heading } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { Suspense, useRef } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import {
  AdminMessageList,
  AdminMessageListSkeleton,
} from '@/features/admin/messages/ui/admin-message-list.component';
import { AdminLayout } from '@/features/admin/ui/admin-layout.component';

export default function AdminMessagesPageContent() {
  const { t } = useTranslation();
  const titleRef = useRef<HTMLHeadingElement>(null);

  return (
    <AdminLayout>
      <section aria-labelledby="admin-messages-title">
        <Heading
          ref={titleRef}
          as="h2"
          tabIndex={-1}
          id="admin-messages-title"
          size="4"
          mb="3"
          className="text-highlight"
        >
          {t('admin.messages.title')}
        </Heading>

        <ErrorBoundary FallbackComponent={QueryErrorFallback}>
          <Suspense fallback={<AdminMessageListSkeleton />}>
            <AdminMessageList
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
