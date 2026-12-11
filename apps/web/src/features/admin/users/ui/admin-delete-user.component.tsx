import type { userListEntrySchema } from '@logpose/contracts/features/users/schemas';
import { Button } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import type { PropsWithChildren } from 'react';
import type * as z from 'zod/v4';

import { DeleteAccountDialog } from '@/components/delete-account-dialog/delete-account-dialog.component';
import { useDeleteUserMutation } from '@/features/admin/users/api/use-admin-users';

type AdminDeleteUserProps = PropsWithChildren<{
  user: Pick<z.infer<typeof userListEntrySchema>, '_id' | 'username' | 'email'>;
  onDeleted: () => unknown;
}>;

export function AdminDeleteUser({
  user,
  onDeleted,
  children,
}: AdminDeleteUserProps) {
  const { t } = useTranslation();
  const deleteUser = useDeleteUserMutation(onDeleted);
  const { username } = user;

  return (
    <DeleteAccountDialog
      email={user.email}
      title={t('admin.users.delete_title', { username })}
      description={t('admin.users.delete_description')}
      isPending={deleteUser.isPending}
      onConfirm={() => deleteUser.mutate(user._id)}
    >
      <Button
        color="red"
        className="w-fit min-w-24 shrink-0"
        aria-label={t('admin.users.delete_label', { username })}
      >
        {children}
      </Button>
    </DeleteAccountDialog>
  );
}
