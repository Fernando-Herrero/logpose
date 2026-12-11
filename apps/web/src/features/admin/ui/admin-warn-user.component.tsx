import { warningReasonSchema } from '@logpose/contracts/features/moderation/schemas';
import { Button, Dialog, Flex, Text, TextArea } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { type FormEvent, useId, useState } from 'react';
import type * as z from 'zod/v4';

import { getFieldErrorMessage } from '@/components/form/field-error-message';
import { useWarnUserMutation } from '@/features/admin/api/use-admin-moderation';

type AdminWarnUserProps = {
  userId: string;
  username: string;
  /** Sin botón si está suspendida, pero montado: así el diálogo se cierra bien tras suspenderla. */
  isActive: boolean;
  focusTitle: () => void;
};

export function AdminWarnUser({
  userId,
  username,
  isActive,
  focusTitle,
}: AdminWarnUserProps) {
  const { t } = useTranslation();
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [issue, setIssue] = useState<z.core.$ZodIssue>();
  const warn = useWarnUserMutation(userId);
  const error = getFieldErrorMessage(issue, t);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = warningReasonSchema.safeParse(reason);
    setIssue(result.error?.issues[0]);

    if (result.success) {
      warn.mutate(result.data, { onSuccess: () => setOpen(false) });
    }
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={nextOpen => {
        setOpen(nextOpen);
        // Cada aviso empieza en blanco.
        if (nextOpen) {
          setReason('');
          setIssue(undefined);
        }
      }}
    >
      {isActive ? (
        <Dialog.Trigger>
          <Button className="w-fit min-w-24 shrink-0">
            {t('admin.warnings.warn')}
          </Button>
        </Dialog.Trigger>
      ) : null}
      <Dialog.Content
        maxWidth="450px"
        onCloseAutoFocus={event => {
          // Si el aviso la suspende, este botón desaparece: el foco pasa al título.
          if (!isActive) {
            event.preventDefault();
            focusTitle();
          }
        }}
      >
        <Dialog.Title className="wrap-anywhere">
          {t('admin.warnings.warn_title', { username })}
        </Dialog.Title>
        <Dialog.Description size="2" mb="4">
          {t('admin.warnings.warn_description')}
        </Dialog.Description>
        <form noValidate onSubmit={handleSubmit}>
          <Flex direction="column" gap="1">
            <label className="flex flex-col gap-1">
              <Text as="span" size="2" weight="bold">
                {t('admin.warnings.reason_label')}
              </Text>
              <TextArea
                required
                rows={4}
                value={reason}
                maxLength={warningReasonSchema.maxLength ?? undefined}
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : undefined}
                onChange={event => setReason(event.target.value)}
              />
            </label>
            {error ? (
              <Text as="span" id={errorId} role="alert" size="1" color="red">
                {error}
              </Text>
            ) : null}
          </Flex>
          <Flex gap="3" mt="4" justify="end">
            <Dialog.Close>
              <Button type="button" variant="outline" color="gray">
                {t('admin.cancel')}
              </Button>
            </Dialog.Close>
            <Button type="submit" disabled={warn.isPending}>
              {t('admin.warnings.warn')}
            </Button>
          </Flex>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
