import { Button } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';

import { DangerZone } from '@/components/danger-zone/danger-zone.component';
import { DeleteAccountDialog } from '@/components/delete-account-dialog/delete-account-dialog.component';
import {
  useAuthSession,
  useDeleteAccountMutation,
} from '@/features/auth/api/use-auth';
import { SettingsPageShell } from '@/features/settings/settings-page-shell.component';

export default function SettingsAccountPageContent() {
  const { t } = useTranslation();
  const { user, isAdmin } = useAuthSession();
  const deleteAccount = useDeleteAccountMutation();

  if (!user) {
    return null;
  }

  const handleDeleteAccount = async () => {
    try {
      await deleteAccount.mutateAsync(user._id);
    } catch {
      toast.error(t('settings.danger_zone.delete_error'));
    }
  };

  return (
    <SettingsPageShell
      titleKey="settings.title_security"
      descriptionKey="settings.text_security"
    >
      {isAdmin ? null : (
        <DangerZone description={t('settings.danger_zone.description')}>
          <DeleteAccountDialog
            email={user.email}
            title={t('settings.danger_zone.confirm_title')}
            description={t('settings.danger_zone.confirm_description')}
            isPending={deleteAccount.isPending}
            onConfirm={handleDeleteAccount}
          >
            <Button color="red" className="w-fit">
              {t('settings.danger_zone.delete_button')}
            </Button>
          </DeleteAccountDialog>
        </DangerZone>
      )}
    </SettingsPageShell>
  );
}
