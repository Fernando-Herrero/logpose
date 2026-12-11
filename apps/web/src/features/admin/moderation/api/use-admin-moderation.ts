import type { userModerationSchema } from '@logpose/contracts/features/moderation/schemas';
import {
  useMutation,
  useQueryClient,
  useSuspenseQuery,
} from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';
import type * as z from 'zod/v4';

import { adminKeys } from '@/features/admin/api/admin.keys';
import { removePostFromCaches } from '@/features/posts/api/posts-cache';
import { profileKeys } from '@/features/profile/api/profile.keys';
import { client } from '@/integrations/orpc/orpc.client';
import { getOrpcErrorCode } from '@/integrations/orpc/orpc-error';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

type UserModeration = z.infer<typeof userModerationSchema>;

export function useAdminModeration(userId: string) {
  return useSuspenseQuery(allQueriesOptions.admin.moderation(userId));
}

/** Avisar, retirar y reactivar devuelven la moderación al día: la ficha la guarda y lo demás se vuelve a pedir. */
function useModerationCache(userId: string) {
  const queryClient = useQueryClient();
  const { queryKey } = allQueriesOptions.admin.moderation(userId);

  // La lista cuenta sus avisos y el perfil dice si sigue activa.
  const refreshUser = () => {
    void queryClient.invalidateQueries({ queryKey: adminKeys.users() });
    void queryClient.invalidateQueries({ queryKey: profileKeys.byId(userId) });
  };

  return {
    isActive: () => queryClient.getQueryData(queryKey)?.isActive,
    save: (moderation: UserModeration) => {
      queryClient.setQueryData(queryKey, moderation);
      refreshUser();
    },
    // Tras un error, la ficha puede estar atrasada (otra pestaña la cambió).
    refresh: () => {
      void queryClient.invalidateQueries({ queryKey });
      refreshUser();
    },
  };
}

type WarnVariables = {
  reason: string;
  /** Si se avisa por un post; `originalId` es el que se borra (en un retweet, el original). */
  post?: { id: string; originalId: string; delete: boolean };
};

export function useWarnUserMutation(userId: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const cache = useModerationCache(userId);

  return useMutation({
    mutationFn: ({ reason, post }: WarnVariables) =>
      client.moderation.warn(
        post
          ? { postId: post.id, reason, deletePost: post.delete }
          : { userId, reason },
      ),
    onSuccess: (moderation, { post }) => {
      cache.save(moderation);

      if (post?.delete) {
        removePostFromCaches(queryClient, post.originalId);
        // Sus retweets salen de más perfiles.
        void queryClient.invalidateQueries({ queryKey: profileKeys.all });
      }

      const deleted = post?.delete === true;
      toast.success(
        t(
          moderation.isActive
            ? deleted
              ? 'admin.warnings.warn_deleted'
              : 'admin.warnings.warn_success'
            : deleted
              ? 'admin.warnings.warn_deleted_suspended'
              : 'admin.warnings.warn_suspended',
        ),
      );
    },
    onError: error => {
      const suspended = getOrpcErrorCode(error) === 'USER_SUSPENDED';
      toast.error(
        t(
          suspended
            ? 'admin.warnings.already_suspended'
            : 'admin.warnings.warn_error',
        ),
      );
      cache.refresh();
    },
  });
}

export function useRetireWarningMutation(userId: string) {
  const { t } = useTranslation();
  const cache = useModerationCache(userId);

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      client.moderation.retire({ params: { id }, body: { reason } }),
    onSuccess: moderation => {
      const reactivated = cache.isActive() === false && moderation.isActive;
      cache.save(moderation);
      toast.success(
        t(
          reactivated
            ? 'admin.warnings.retire_reactivated'
            : 'admin.warnings.retire_success',
        ),
      );
    },
    onError: error => {
      const retired = getOrpcErrorCode(error) === 'WARNING_ALREADY_RETIRED';
      toast.error(
        t(
          retired
            ? 'admin.warnings.already_retired'
            : 'admin.warnings.retire_error',
        ),
      );
      cache.refresh();
    },
  });
}

/** Reactiva sin retirar avisos: el siguiente la vuelve a suspender. */
export function useReactivateUserMutation(userId: string) {
  const { t } = useTranslation();
  const cache = useModerationCache(userId);

  return useMutation({
    mutationFn: () => client.moderation.reactivate({ params: { id: userId } }),
    onSuccess: moderation => {
      cache.save(moderation);
      toast.success(t('admin.warnings.reactivate_success'));
    },
    onError: error => {
      const active = getOrpcErrorCode(error) === 'USER_NOT_SUSPENDED';
      toast.error(
        t(
          active
            ? 'admin.warnings.already_active'
            : 'admin.warnings.reactivate_error',
        ),
      );
      cache.refresh();
    },
  });
}
