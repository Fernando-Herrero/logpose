import { AlertDialog, Button, Flex, Text, TextField } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { type ReactElement, useId, useState } from 'react';

type DeleteAccountDialogProps = {
  /** Botón que abre el diálogo. */
  children: ReactElement;
  email: string;
  title: string;
  description: string;
  isPending: boolean;
  onConfirm: () => void;
};

/** Borrar una cuenta no se puede deshacer: hay que escribir su email. */
export function DeleteAccountDialog({
  children,
  email,
  title,
  description,
  isPending,
  onConfirm,
}: DeleteAccountDialogProps) {
  const { t } = useTranslation();
  const [confirmEmail, setConfirmEmail] = useState('');
  const inputId = useId();
  const isConfirmed = confirmEmail.trim().toLowerCase() === email.toLowerCase();

  return (
    <AlertDialog.Root onOpenChange={() => setConfirmEmail('')}>
      <AlertDialog.Trigger>{children}</AlertDialog.Trigger>
      <AlertDialog.Content maxWidth="450px">
        <AlertDialog.Title>{title}</AlertDialog.Title>
        <AlertDialog.Description size="2">
          {description}
        </AlertDialog.Description>

        <Flex direction="column" gap="2" mt="4">
          <Text
            as="label"
            htmlFor={inputId}
            size="2"
            className="text-foreground/85"
          >
            {t('settings.danger_zone.confirm_email_label', { email })}
          </Text>
          <TextField.Root
            id={inputId}
            value={confirmEmail}
            onChange={e => setConfirmEmail(e.target.value)}
            placeholder={email}
          />
        </Flex>

        <Flex gap="3" mt="4" justify="end">
          <AlertDialog.Cancel>
            <Button variant="outline" color="gray">
              {t('settings.danger_zone.confirm_cancel')}
            </Button>
          </AlertDialog.Cancel>
          <AlertDialog.Action>
            <Button
              color="red"
              disabled={!isConfirmed || isPending}
              onClick={onConfirm}
            >
              {t('settings.danger_zone.confirm_action')}
            </Button>
          </AlertDialog.Action>
        </Flex>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
