import { Button, Card, Flex, Heading, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useId, useRef } from 'react';

import {
  useAdminModeration,
  useRetireWarningMutation,
  useWarnUserMutation,
} from '@/features/admin/api/use-admin-moderation';
import { AdminReasonDialog } from '@/features/admin/ui/admin-reason-dialog.component';

type AdminUserWarningsProps = { userId: string; username: string };

export function AdminUserWarnings({
  userId,
  username,
}: AdminUserWarningsProps) {
  const { t, i18n } = useTranslation();
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { data } = useAdminModeration(userId);
  const warn = useWarnUserMutation(userId);
  const retire = useRetireWarningMutation(userId);
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language);
  const focusTitle = () => titleRef.current?.focus({ preventScroll: true });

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
          <AdminReasonDialog
            trigger={
              data.isActive ? (
                <Button className="w-fit min-w-24 shrink-0">
                  {t('admin.warnings.warn')}
                </Button>
              ) : null
            }
            title={t('admin.warnings.warn_title', { username })}
            description={t('admin.warnings.warn_description')}
            submitLabel={t('admin.warnings.warn')}
            isPending={warn.isPending}
            onSubmit={(reason, close) =>
              warn.mutate(reason, { onSuccess: close })
            }
            focusTitle={focusTitle}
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
                    <AdminReasonDialog
                      trigger={
                        warning.retired ? null : (
                          <Button
                            size="1"
                            variant="soft"
                            color="gray"
                            className="w-fit"
                            aria-label={t('admin.warnings.retire_label', {
                              date: formatDate(warning.createdAt),
                            })}
                          >
                            {t('admin.warnings.retire')}
                          </Button>
                        )
                      }
                      title={t('admin.warnings.retire_title')}
                      description={t('admin.warnings.retire_description', {
                        username,
                      })}
                      submitLabel={t('admin.warnings.retire')}
                      isPending={retire.isPending}
                      onSubmit={(reason, close) =>
                        retire.mutate(
                          { id: warning._id, reason },
                          { onSuccess: close },
                        )
                      }
                      focusTitle={focusTitle}
                    />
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
