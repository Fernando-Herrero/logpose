import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';

import { adminKeys } from '@/features/admin/api/admin.keys';
import { removeFailedNotificationFromCache } from '@/features/admin/api/admin-cache';
import { client } from '@/integrations/orpc/orpc.client';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useAdminFailedNotifications() {
  return useSuspenseInfiniteQuery(
    allQueriesOptions.admin.failedNotifications(),
  );
}

/** Sin suspense: la pestaña sale ya y el número llega después. */
export function useAdminFailedNotificationCount() {
  return useQuery(allQueriesOptions.admin.failedNotificationCount());
}

/** Al acertar, la fila sale de la lista; al fallar, puede que ya se resolviera en otra pestaña. */
export function useRetryFailedNotificationMutation(onSuccess: () => void) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (id: string) =>
      client.notifications.failed.retry({ params: { id } }),
    onSuccess: (_result, id) => {
      toast.success(t('admin.notifications.retry_success'));
      removeFailedNotificationFromCache(queryClient, id);
      onSuccess();
    },
    onError: () => {
      toast.error(t('admin.notifications.retry_error'));
      void queryClient.invalidateQueries({
        queryKey: adminKeys.failedNotifications(),
      });
    },
  });
}

export function useDiscardFailedNotificationMutation() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (id: string) =>
      client.notifications.failed.discard({ params: { id } }),
    onSuccess: (_result, id) => {
      toast.success(t('admin.notifications.discard_success'));
      removeFailedNotificationFromCache(queryClient, id);
    },
    onError: () => {
      toast.error(t('admin.notifications.discard_error'));
      void queryClient.invalidateQueries({
        queryKey: adminKeys.failedNotifications(),
      });
    },
  });
}

export function useRetryAllFailedNotificationsMutation(onSuccess: () => void) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: () => client.notifications.failed.retryAll(),
    onSuccess: ({ retried }) => {
      toast.success(
        t('admin.notifications.retry_all_success', { count: retried }),
      );
      void queryClient.invalidateQueries({
        queryKey: adminKeys.failedNotifications(),
      });
      onSuccess();
    },
    onError: () => toast.error(t('admin.notifications.retry_all_error')),
  });
}
