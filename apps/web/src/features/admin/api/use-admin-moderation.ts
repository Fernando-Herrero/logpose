import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';

import { adminKeys } from '@/features/admin/api/admin.keys';
import { profileKeys } from '@/features/profile/api/profile.keys';
import { client } from '@/integrations/orpc/orpc.client';
import { getOrpcErrorCode } from '@/integrations/orpc/orpc-error';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useAdminModeration(userId: string) {
  return useSuspenseQuery(allQueriesOptions.admin.moderation(userId));
}

export function useWarnUserMutation(userId: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { queryKey } = allQueriesOptions.admin.moderation(userId);

  // La lista cuenta sus avisos y el perfil dice si sigue activa.
  const invalidateUser = () => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.users() });
    void queryClient.invalidateQueries({ queryKey: profileKeys.byId(userId) });
  };

  return useMutation({
    mutationFn: (reason: string) => client.moderation.warn({ userId, reason }),
    onSuccess: moderation => {
      queryClient.setQueryData(queryKey, moderation);
      invalidateUser();
      toast.success(
        t(
          moderation.isActive
            ? 'admin.warnings.warn_success'
            : 'admin.warnings.warn_suspended',
        ),
      );
    },
    onError: error => {
      // Suspendida en otra pestaña: la ficha se pone al día.
      const suspended = getOrpcErrorCode(error) === 'USER_SUSPENDED';
      toast.error(
        t(
          suspended
            ? 'admin.warnings.already_suspended'
            : 'admin.warnings.warn_error',
        ),
      );
      void queryClient.invalidateQueries({ queryKey });
      invalidateUser();
    },
  });
}
