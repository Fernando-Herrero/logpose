import { AlertDialog, Button, Flex } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useRef } from 'react';

import { useDeleteMessageMutation } from '@/features/admin/api/use-admin-messages';

type AdminDeleteMessageProps = {
  messageId: string;
  subject: string;
  /** Id del título: distingue este botón de los de las otras filas. */
  subjectId: string;
  focusTitle: () => void;
};

export function AdminDeleteMessage({
  messageId,
  subject,
  subjectId,
  focusTitle,
}: AdminDeleteMessageProps) {
  const { t } = useTranslation();
  const deleteMessage = useDeleteMessageMutation();
  const isConfirmedRef = useRef(false);

  function handleConfirm() {
    isConfirmedRef.current = true;
    deleteMessage.mutate(messageId);
  }

  return (
    <AlertDialog.Root
      onOpenChange={open => {
        if (open) isConfirmedRef.current = false;
      }}
    >
      <AlertDialog.Trigger>
        <Button color="red" aria-describedby={subjectId}>
          {t('admin.messages.delete')}
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Content
        maxWidth="450px"
        onCloseAutoFocus={event => {
          // El botón pulsado desaparece con su mensaje: el foco pasa al título.
          if (isConfirmedRef.current) {
            event.preventDefault();
            focusTitle();
          }
        }}
      >
        <AlertDialog.Title className="wrap-anywhere">
          {t('admin.messages.delete_title', { subject })}
        </AlertDialog.Title>
        <AlertDialog.Description size="2">
          {t('admin.messages.delete_description')}
        </AlertDialog.Description>
        <Flex gap="3" mt="4" justify="end">
          <AlertDialog.Cancel>
            <Button variant="outline" color="gray">
              {t('admin.messages.delete_cancel')}
            </Button>
          </AlertDialog.Cancel>
          <AlertDialog.Action>
            <Button
              color="red"
              disabled={deleteMessage.isPending}
              onClick={handleConfirm}
            >
              {t('admin.messages.delete')}
            </Button>
          </AlertDialog.Action>
        </Flex>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
