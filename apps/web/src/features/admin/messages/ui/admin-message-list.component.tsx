import type { contactMessageSchema } from '@logpose/contracts/features/contact/schemas';
import {
  Badge,
  Button,
  Card,
  Flex,
  Heading,
  Skeleton,
  Text,
} from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { useId } from 'react';
import type * as z from 'zod/v4';

import {
  useAdminMessages,
  useDeleteMessageMutation,
  useSetMessageResolvedMutation,
} from '@/features/admin/messages/api/use-admin-messages';
import { AdminConfirmDelete } from '@/features/admin/ui/admin-confirm-delete.component';
import { AdminLoadMore } from '@/features/admin/ui/admin-load-more.component';

type AdminMessageProps = {
  message: z.infer<typeof contactMessageSchema>;
  focusTitle: () => void;
};

function AdminMessage({ message, focusTitle }: AdminMessageProps) {
  const { t, i18n } = useTranslation();
  const setResolved = useSetMessageResolvedMutation(focusTitle);
  const deleteMessage = useDeleteMessageMutation();
  const subjectId = useId();
  const { _id, resolved, userId } = message;
  const replySubject = encodeURIComponent(`Re: ${message.subject}`);

  return (
    <Card asChild className="card p-4">
      <article aria-labelledby={subjectId}>
        <Flex align="start" justify="between" gap="3">
          <Heading
            as="h3"
            id={subjectId}
            size="3"
            className="text-highlight min-w-0 wrap-anywhere"
          >
            {message.subject}
          </Heading>
          <Badge color={resolved ? 'green' : 'orange'} className="shrink-0">
            {t(resolved ? 'admin.messages.resolved' : 'admin.messages.pending')}
          </Badge>
        </Flex>
        {/* El nombre va en su línea: lo escribe cualquiera y podría imitar un correo. */}
        <Text as="p" size="2" className="wrap-anywhere">
          {message.name} {message.surname}
        </Text>
        <Text as="p" size="1" color="gray" mb="3" className="wrap-anywhere">
          {message.email} ·{' '}
          <time dateTime={message.createdAt}>
            {new Date(message.createdAt).toLocaleString(i18n.language)}
          </time>
        </Text>
        <Text
          as="p"
          size="2"
          mb="4"
          className="wrap-anywhere whitespace-pre-wrap"
        >
          {message.message}
        </Text>
        <Flex align="center" gap="2" wrap="wrap">
          <Button asChild>
            <a
              href={`mailto:${message.email}?subject=${replySubject}`}
              aria-describedby={subjectId}
            >
              {t('admin.messages.reply')}
            </a>
          </Button>
          <Button
            variant="outline"
            color="gray"
            aria-describedby={subjectId}
            onClick={() => setResolved.mutate({ id: _id, resolved: !resolved })}
          >
            {t(resolved ? 'admin.messages.reopen' : 'admin.messages.resolve')}
          </Button>
          {userId ? (
            <Button asChild variant="outline" color="gray">
              <Link
                href={`/dashboard/admin/users/${userId}`}
                aria-describedby={subjectId}
              >
                {t('admin.messages.view_user')}
              </Link>
            </Button>
          ) : null}
          <AdminConfirmDelete
            label={t('admin.messages.delete')}
            title={t('admin.messages.delete_title', {
              subject: message.subject,
            })}
            description={t('admin.messages.delete_description')}
            subjectId={subjectId}
            isPending={deleteMessage.isPending}
            onConfirm={() => deleteMessage.mutate(_id)}
            focusTitle={focusTitle}
          />
        </Flex>
      </article>
    </Card>
  );
}

type AdminMessageListProps = { focusTitle: () => void };

export function AdminMessageList({ focusTitle }: AdminMessageListProps) {
  const { t } = useTranslation();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useAdminMessages();
  const messages = data.pages.flatMap(page => page.messages);

  if (messages.length === 0 && !hasNextPage) {
    return (
      <Text as="p" size="2" className="text-foreground/50 italic">
        {t('admin.messages.empty')}
      </Text>
    );
  }

  return (
    <Flex direction="column" gap="4">
      <Flex asChild direction="column" gap="3">
        <ul className="m-0 list-none p-0">
          {messages.map(message => (
            <li key={message._id}>
              <AdminMessage message={message} focusTitle={focusTitle} />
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

export function AdminMessageListSkeleton() {
  return (
    <Flex direction="column" gap="3">
      {Array.from({ length: 3 }, (_, index) => (
        <Skeleton key={index} height="160px" />
      ))}
    </Flex>
  );
}
