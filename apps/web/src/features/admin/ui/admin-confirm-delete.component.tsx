import { AlertDialog, Button, Flex } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useRef } from 'react';

type AdminConfirmDeleteProps = {
  /** Texto del botón y de la confirmación. */
  label: string;
  title: string;
  description: string;
  /** Id del título de la fila: el botón lo lleva como descripción y así se distingue del de las otras. */
  subjectId: string;
  isPending: boolean;
  onConfirm: () => void;
  focusTitle: () => void;
};

/** Botón rojo que pide confirmación antes de quitar una fila del panel. */
export function AdminConfirmDelete({
  label,
  title,
  description,
  subjectId,
  isPending,
  onConfirm,
  focusTitle,
}: AdminConfirmDeleteProps) {
  const { t } = useTranslation();
  const isConfirmedRef = useRef(false);

  return (
    <AlertDialog.Root
      onOpenChange={open => {
        if (open) isConfirmedRef.current = false;
      }}
    >
      <AlertDialog.Trigger>
        <Button color="red" aria-describedby={subjectId}>
          {label}
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Content
        maxWidth="450px"
        onCloseAutoFocus={event => {
          // El botón pulsado desaparece con su fila: el foco pasa al título.
          if (isConfirmedRef.current) {
            event.preventDefault();
            focusTitle();
          }
        }}
      >
        <AlertDialog.Title className="wrap-anywhere">{title}</AlertDialog.Title>
        <AlertDialog.Description size="2">
          {description}
        </AlertDialog.Description>
        <Flex gap="3" mt="4" justify="end">
          <AlertDialog.Cancel>
            <Button variant="outline" color="gray">
              {t('admin.cancel')}
            </Button>
          </AlertDialog.Cancel>
          <AlertDialog.Action>
            <Button
              color="red"
              disabled={isPending}
              onClick={() => {
                isConfirmedRef.current = true;
                onConfirm();
              }}
            >
              {label}
            </Button>
          </AlertDialog.Action>
        </Flex>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
