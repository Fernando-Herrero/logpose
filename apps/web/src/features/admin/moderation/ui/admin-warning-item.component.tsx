import type { warningSchema } from '@logpose/contracts/features/moderation/schemas';
import { Button, Flex, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

import { useRetireWarningMutation } from '@/features/admin/moderation/api/use-admin-moderation';
import { AdminReasonDialog } from '@/features/admin/moderation/ui/admin-reason-dialog.component';

type AdminWarningItemProps = {
  warning: z.infer<typeof warningSchema>;
  userId: string;
  username: string;
  focusTitle: () => void;
};

/** Un aviso de la ficha: motivo, post, fechas y, si sigue vigente, «Retirar». */
export function AdminWarningItem({
  warning,
  userId,
  username,
  focusTitle,
}: AdminWarningItemProps) {
  const { t, i18n } = useTranslation();
  const retire = useRetireWarningMutation(userId);
  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString(i18n.language);

  return (
    <Flex asChild direction="column" gap="1">
      <li>
        <Text as="p" size="2" className="wrap-anywhere">
          {/* Tachado y además dicho en texto: el lector de pantalla no lee el tachado. */}
          {warning.retired ? <s>{warning.reason}</s> : warning.reason}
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
          <Text as="p" size="1" color="gray" className="wrap-anywhere">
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
                variant="outline"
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
          description={t('admin.warnings.retire_description', { username })}
          submitLabel={t('admin.warnings.retire')}
          isPending={retire.isPending}
          onSubmit={(reason, close) =>
            retire.mutate({ id: warning._id, reason }, { onSuccess: close })
          }
          restoreFocus={focusTitle}
        />
      </li>
    </Flex>
  );
}
