import { AlertDialog, Button, Flex } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { type RefObject, useRef } from 'react';

type PostDeleteDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  /** El «…» que lo abrió: el foco vuelve ahí si no se borra. */
  triggerRef: RefObject<HTMLButtonElement | null>;
};

export function PostDeleteDialog({
  open,
  onOpenChange,
  onConfirm,
  triggerRef,
}: PostDeleteDialogProps) {
  const { t } = useTranslation();
  const isConfirmedRef = useRef(false);

  return (
    <AlertDialog.Root open={open} onOpenChange={onOpenChange}>
      <AlertDialog.Content
        maxWidth="450px"
        onCloseAutoFocus={event => {
          event.preventDefault();
          // Al borrar, el botón «…» desaparece con el post: el foco pasa al contenido.
          const target = isConfirmedRef.current
            ? document.getElementById('main')
            : triggerRef.current;
          target?.focus({ preventScroll: true });
        }}
      >
        <AlertDialog.Title>{t('posts.delete_confirm_title')}</AlertDialog.Title>
        <AlertDialog.Description size="2">
          {t('posts.delete_confirm_description')}
        </AlertDialog.Description>
        <Flex gap="3" mt="4" justify="end">
          <AlertDialog.Cancel>
            <Button variant="outline" color="gray">
              {t('posts.delete_confirm_cancel')}
            </Button>
          </AlertDialog.Cancel>
          <AlertDialog.Action>
            <Button
              color="red"
              onClick={() => {
                isConfirmedRef.current = true;
                onConfirm();
              }}
            >
              {t('posts.delete_confirm_action')}
            </Button>
          </AlertDialog.Action>
        </Flex>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
