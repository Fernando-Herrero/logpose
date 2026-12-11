import { AlertDialog, Button, Flex } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useState } from 'react';

import { useReactivateUserMutation } from '@/features/admin/moderation/api/use-admin-moderation';

type AdminReactivateUserProps = {
  userId: string;
  username: string;
  /** Sin botón si está activa, pero montado: así el diálogo se cierra bien tras reactivarla. */
  isActive: boolean;
  focusTitle: () => void;
};

/** Reactiva sin retirar avisos: la confirmación lo dice, porque el siguiente la vuelve a suspender. */
export function AdminReactivateUser({
  userId,
  username,
  isActive,
  focusTitle,
}: AdminReactivateUserProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const reactivate = useReactivateUserMutation(userId);

  return (
    <AlertDialog.Root open={open} onOpenChange={setOpen}>
      {isActive ? null : (
        <AlertDialog.Trigger>
          <Button className="w-fit min-w-24 shrink-0">
            {t('admin.warnings.reactivate')}
          </Button>
        </AlertDialog.Trigger>
      )}
      <AlertDialog.Content
        maxWidth="450px"
        onCloseAutoFocus={event => {
          if (isActive) {
            event.preventDefault();
            focusTitle();
          }
        }}
      >
        <AlertDialog.Title className="wrap-anywhere">
          {t('admin.warnings.reactivate_title', { username })}
        </AlertDialog.Title>
        <AlertDialog.Description size="2">
          {t('admin.warnings.reactivate_description')}
        </AlertDialog.Description>
        <Flex gap="3" mt="4" justify="end">
          <AlertDialog.Cancel>
            <Button variant="outline" color="gray">
              {t('admin.cancel')}
            </Button>
          </AlertDialog.Cancel>
          <Button
            disabled={reactivate.isPending}
            onClick={() =>
              reactivate.mutate(undefined, { onSuccess: () => setOpen(false) })
            }
          >
            {t('admin.warnings.reactivate')}
          </Button>
        </Flex>
      </AlertDialog.Content>
    </AlertDialog.Root>
  );
}
