import type { notificationSchema } from '@logpose/contracts/features/notifications/schemas';
import { Flex, Text } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

import { RelativeTime } from '@/components/relative-time/relative-time.component';
import { PostAuthorAvatar } from '@/features/posts/ui/post-author-avatar.component';
import { getUserDisplayName } from '@/features/profile/profile.constants';

type NotificationItemProps = {
  notification: z.infer<typeof notificationSchema>;
};

export function NotificationItem({ notification }: NotificationItemProps) {
  const { t } = useTranslation();
  const { type, from, postId, excerpt, read, createdAt } = notification;

  return (
    <Flex
      asChild
      gap="3"
      align="start"
      p="4"
      className={read ? undefined : 'bg-highlight/10'}
    >
      <li>
        <PostAuthorAvatar author={from} />
        <Link
          href={
            postId
              ? `/dashboard/posts/${postId}`
              : `/dashboard/users/${from._id}`
          }
          className="group min-w-0 flex-1"
        >
          <Text
            as="p"
            size="2"
            weight="medium"
            className="text-highlight wrap-anywhere underline-offset-2 group-hover:underline"
          >
            {read ? null : (
              <span className="sr-only">{t('notifications.unread')}: </span>
            )}
            {t(`notifications.types.${type}`, {
              name: getUserDisplayName(from),
            })}
          </Text>
          {excerpt ? (
            <Text
              as="p"
              size="2"
              className="text-foreground/75 line-clamp-2 wrap-anywhere"
            >
              {excerpt}
            </Text>
          ) : null}
          {createdAt ? <RelativeTime iso={createdAt} /> : null}
        </Link>
      </li>
    </Flex>
  );
}
