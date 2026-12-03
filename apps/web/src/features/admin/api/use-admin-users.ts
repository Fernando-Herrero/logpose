import {
  useMutation,
  useQueryClient,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';

import { removeUserFromCaches } from '@/features/admin/api/admin-cache';
import { profileKeys } from '@/features/profile/api/profile.keys';
import { client } from '@/integrations/orpc/orpc.client';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useAdminUsers(search: string) {
  return useSuspenseInfiniteQuery(allQueriesOptions.admin.users(search));
}

export function useDeleteUserMutation(onDeleted: () => unknown) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (userId: string) =>
      client.users.delete({ params: { id: userId } }),
    onSuccess: async (_result, userId) => {
      toast.success(t('admin.users.delete_success'));
      removeUserFromCaches(queryClient, userId);
      // Antes de quitar su perfil: si su página siguiera abierta, lo volvería a pedir.
      await onDeleted();
      queryClient.removeQueries({ queryKey: profileKeys.byId(userId) });
      // Con la cuenta se van sus posts, comentarios, avisos y seguimientos.
      void queryClient.invalidateQueries();
    },
    onError: () => {
      toast.error(t('settings.danger_zone.delete_error'));
    },
  });
}
