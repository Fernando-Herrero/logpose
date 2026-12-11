import { Button, Card, Flex, Heading, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useId, useRef } from 'react';

import {
  useAdminModeration,
  useWarnUserMutation,
} from '@/features/admin/moderation/api/use-admin-moderation';
import { AdminReactivateUser } from '@/features/admin/moderation/ui/admin-reactivate-user.component';
import { AdminReasonDialog } from '@/features/admin/moderation/ui/admin-reason-dialog.component';
import { AdminWarningItem } from '@/features/admin/moderation/ui/admin-warning-item.component';

type AdminUserWarningsProps = { userId: string; username: string };

export function AdminUserWarnings({
  userId,
  username,
}: AdminUserWarningsProps) {
  const { t } = useTranslation();
  const titleId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const { data } = useAdminModeration(userId);
  const warn = useWarnUserMutation(userId);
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
              warn.mutate({ reason }, { onSuccess: close })
            }
            restoreFocus={focusTitle}
          />
          <AdminReactivateUser
            userId={userId}
            username={username}
            isActive={data.isActive}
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
                <AdminWarningItem
                  key={warning._id}
                  warning={warning}
                  userId={userId}
                  username={username}
                  focusTitle={focusTitle}
                />
              ))}
            </ol>
          </Flex>
        )}
      </section>
    </Card>
  );
}
