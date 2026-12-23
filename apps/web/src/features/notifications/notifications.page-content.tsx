import { Box, Button, Flex, Heading, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { Suspense, useEffect } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import {
  useMarkNotificationsReadMutation,
  useNotificationsInfinite,
} from '@/features/notifications/api/use-notifications';
import { NotificationItem } from '@/features/notifications/ui/notification-item.component';
import { PostFeedSkeleton } from '@/features/posts/ui/post-card-skeleton.component';

function NotificationList() {
  const { t } = useTranslation();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useNotificationsInfinite();
  const notifications = data.pages.flatMap(page => page.notifications);
  const { mutate: markRead } = useMarkNotificationsReadMutation();
  const newestUnreadId = notifications.find(({ read }) => !read)?._id;

  useEffect(() => {
    if (newestUnreadId) markRead(newestUnreadId);
  }, [newestUnreadId, markRead]);

  if (notifications.length === 0) {
    return (
      <Text
        as="p"
        size="2"
        align="center"
        className="text-foreground/50 py-12 italic"
      >
        {t('notifications.empty')}
      </Text>
    );
  }

  return (
    <Flex direction="column" gap="4">
      <ul className="card divide-highlight/15 m-0 list-none divide-y overflow-hidden rounded-lg p-0">
        {notifications.map(notification => (
          <NotificationItem
            key={notification._id}
            notification={notification}
          />
        ))}
      </ul>
      {hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          color="gray"
          className="self-center"
          loading={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {t('notifications.load_more')}
        </Button>
      ) : null}
    </Flex>
  );
}

export default function NotificationsPageContent() {
  const { t } = useTranslation();

  return (
    <Box className="mx-auto max-w-2xl pb-24">
      <Heading
        as="h1"
        size="6"
        mb="4"
        className="font-one-piece text-highlight tracking-wide"
      >
        {t('notifications.title')}
      </Heading>
      <ErrorBoundary FallbackComponent={QueryErrorFallback}>
        <Suspense fallback={<PostFeedSkeleton />}>
          <NotificationList />
        </Suspense>
      </ErrorBoundary>
    </Box>
  );
}
