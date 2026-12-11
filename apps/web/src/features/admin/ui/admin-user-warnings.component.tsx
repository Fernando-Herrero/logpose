import { Card, Flex, Heading, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useId, useRef } from 'react';

import { useAdminModeration } from '@/features/admin/api/use-admin-moderation';
import { AdminWarnUser } from '@/features/admin/ui/admin-warn-user.component';

type AdminUserWarningsProps = { userId: string; username: string };

export function AdminUserWarnings({
  userId,
  username,
}: AdminUserWarningsProps) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { data } = useAdminModeration(userId);
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language);

  return (
    <Card asChild className="card p-4">
      <section aria-labelledby={titleId}>
        <Flex align="center" justify="between" gap="3" mb="3">
          <Heading
            ref={titleRef}
            as="h2"
            tabIndex={-1}
            id={titleId}
            size="3"
            className="text-highlight"
          >
            {t('admin.warnings.title')}
          </Heading>
          {/* A una cuenta suspendida no se le avisa. */}
          <AdminWarnUser
            userId={userId}
            username={username}
            isActive={data.isActive}
            focusTitle={() => titleRef.current?.focus({ preventScroll: true })}
          />
        </Flex>
        {data.warnings.length === 0 ? (
          <Text as="p" size="2" color="gray">
            {t('admin.warnings.empty')}
          </Text>
        ) : (
          <Flex asChild direction="column" gap="4">
            <ol className="m-0 list-none p-0">
              {data.warnings.map(warning => (
                <Flex asChild key={warning._id} direction="column" gap="1">
                  <li>
                    <Text as="p" size="2" className="wrap-anywhere">
                      {/* Tachado y además dicho en texto: el lector de pantalla no lee el tachado. */}
                      {warning.retired ? (
                        <s>{warning.reason}</s>
                      ) : (
                        warning.reason
                      )}
                    </Text>
                    {warning.post ? (
                      <blockquote className="border-highlight/20 m-0 border-l-2 pl-3">
                        <Text
                          as="p"
                          size="2"
                          color="gray"
                          className="wrap-anywhere whitespace-pre-wrap"
                        >
                          {warning.post.text}
                        </Text>
                      </blockquote>
                    ) : null}
                    <Text as="p" size="1" color="gray">
                      <time dateTime={warning.createdAt}>
                        {formatDate(warning.createdAt)}
                      </time>
                    </Text>
                    {warning.retired ? (
                      <Text
                        as="p"
                        size="1"
                        color="gray"
                        className="wrap-anywhere"
                      >
                        {t('admin.warnings.retired', {
                          date: formatDate(warning.retired.at),
                          reason: warning.retired.reason,
                        })}
                      </Text>
                    ) : null}
                  </li>
                </Flex>
              ))}
            </ol>
          </Flex>
        )}
      </section>
    </Card>
  );
}
