import { warningReasonSchema } from '@logpose/contracts/features/moderation/schemas';
import { Button, Dialog, Flex, Text, TextArea } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { type FormEvent, type ReactElement, useId, useState } from 'react';
import type * as z from 'zod/v4';

import { getFieldErrorMessage } from '@/components/form/field-error-message';

type AdminReasonDialogProps = {
  /** Sin botón cuando ya no aplica, pero montado: así el diálogo se cierra bien y el foco pasa al título. */
  trigger: ReactElement | null;
  title: string;
  description: string;
  submitLabel: string;
  isPending: boolean;
  onSubmit: (reason: string, close: () => void) => void;
  focusTitle: () => void;
};

/** Pide el motivo de un aviso o de su retirada: el usuario lo lee tal cual. */
export function AdminReasonDialog({
  trigger,
  title,
  description,
  submitLabel,
  isPending,
  onSubmit,
  focusTitle,
}: AdminReasonDialogProps) {
  const { t } = useTranslation();
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [issue, setIssue] = useState<z.core.$ZodIssue>();
  const error = getFieldErrorMessage(issue, t);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = warningReasonSchema.safeParse(reason);
    setIssue(result.error?.issues[0]);

    if (result.success) {
      onSubmit(result.data, () => setOpen(false));
    }
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={nextOpen => {
        setOpen(nextOpen);
        // Cada motivo empieza en blanco.
        if (nextOpen) {
          setReason('');
          setIssue(undefined);
        }
      }}
    >
      {trigger ? <Dialog.Trigger>{trigger}</Dialog.Trigger> : null}
      <Dialog.Content
        maxWidth="450px"
        onCloseAutoFocus={event => {
          if (!trigger) {
            event.preventDefault();
            focusTitle();
          }
        }}
      >
        <Dialog.Title className="wrap-anywhere">{title}</Dialog.Title>
        <Dialog.Description size="2" mb="4">
          {description}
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
            <Button type="submit" disabled={isPending}>
              {submitLabel}
            </Button>
          </Flex>
        </form>
      </Dialog.Content>
    </Dialog.Root>
  );
}
