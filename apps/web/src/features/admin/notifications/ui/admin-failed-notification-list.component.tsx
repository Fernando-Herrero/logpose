import type { failedNotificationSchema } from '@logpose/contracts/features/notifications/schemas';
import { Button, Card, Flex, Heading, Skeleton, Text } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { useId } from 'react';
import type * as z from 'zod/v4';

import {
  useAdminFailedNotifications,
  useDiscardFailedNotificationMutation,
  useRetryAllFailedNotificationsMutation,
  useRetryFailedNotificationMutation,
} from '@/features/admin/notifications/api/use-admin-failed-notifications';
import { AdminConfirmDelete } from '@/features/admin/ui/admin-confirm-delete.component';
import { AdminLoadMore } from '@/features/admin/ui/admin-load-more.component';

type FailedNotification = z.infer<typeof failedNotificationSchema>;

type AdminFailedNotificationProps = {
  notification: FailedNotification;
  focusTitle: () => void;
};

function AdminFailedNotification({
  notification,
  focusTitle,
}: AdminFailedNotificationProps) {
  const { t, i18n } = useTranslation();
  const retry = useRetryFailedNotificationMutation(focusTitle);
  const discard = useDiscardFailedNotificationMutation();
  const titleId = useId();
  const { _id, from, to } = notification;
  // Origen y destino pueden ser la misma cuenta: una ficha por cuenta.
  const accounts = (from?._id === to?._id ? [from] : [from, to]).filter(
    user => user !== null,
  );
  const name = (user: FailedNotification['from']) =>
    user ? `@${user.username}` : t('admin.notifications.deleted_account');

  return (
    <Card asChild className="card p-4">
      <article aria-labelledby={titleId}>
        <Heading
          as="h3"
          id={titleId}
          size="3"
          className="text-highlight wrap-anywhere"
        >
          {t('admin.notifications.row_title', {
            type: t(`admin.notifications.types.${notification.type}`),
            from: name(from),
            to: name(to),
          })}
        </Heading>
        <Text as="p" size="1" color="gray" mb="4" className="wrap-anywhere">
          {t('admin.notifications.error', { message: notification.error })} ·{' '}
          <time dateTime={notification.failedAt}>
            {new Date(notification.failedAt).toLocaleString(i18n.language)}
          </time>
        </Text>
        <Flex align="center" gap="2" wrap="wrap">
          <Button
            aria-describedby={titleId}
            // Sin `disabled`, que tira el foco: un segundo clic no hace nada.
            onClick={() => !retry.isPending && retry.mutate(_id)}
          >
            {t(
              retry.isPending
                ? 'admin.notifications.retry_pending'
                : 'admin.notifications.retry',
            )}
          </Button>
          {accounts.map(user => (
            <Button key={user._id} asChild variant="outline" color="gray">
              <Link href={`/dashboard/admin/users/${user._id}`}>
                {t('admin.notifications.view_user', { name: name(user) })}
              </Link>
            </Button>
          ))}
          <AdminConfirmDelete
            label={t('admin.notifications.discard')}
            title={t('admin.notifications.discard_title')}
            description={t('admin.notifications.discard_description')}
            subjectId={titleId}
            isPending={discard.isPending}
            onConfirm={() => discard.mutate(_id)}
            focusTitle={focusTitle}
          />
        </Flex>
      </article>
    </Card>
  );
}

type AdminFailedNotificationListProps = { focusTitle: () => void };

export function AdminFailedNotificationList({
  focusTitle,
}: AdminFailedNotificationListProps) {
  const { t } = useTranslation();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useAdminFailedNotifications();
  const retryAll = useRetryAllFailedNotificationsMutation(focusTitle);
  const notifications = data.pages.flatMap(page => page.notifications);

  if (notifications.length === 0 && !hasNextPage) {
    return (
      <Text as="p" size="2" className="text-foreground/50 italic">
        {t('admin.notifications.empty')}
      </Text>
    );
  }

  return (
    <Flex direction="column" gap="4">
      <Button
        variant="outline"
        color="gray"
        className="self-end"
        onClick={() => !retryAll.isPending && retryAll.mutate()}
      >
        {t(
          retryAll.isPending
            ? 'admin.notifications.retry_pending'
            : 'admin.notifications.retry_all',
        )}
      </Button>

      <Flex asChild direction="column" gap="3">
        <ul className="m-0 list-none p-0">
          {notifications.map(notification => (
            <li key={notification._id}>
              <AdminFailedNotification
                notification={notification}
                focusTitle={focusTitle}
              />
            </li>
          ))}
        </ul>
      </Flex>

      {hasNextPage ? (
        <AdminLoadMore
          isPending={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        />
      ) : null}
    </Flex>
  );
}

export function AdminFailedNotificationListSkeleton() {
  return (
    <Flex direction="column" gap="3">
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} height="120px" />
      ))}
    </Flex>
  );
}
