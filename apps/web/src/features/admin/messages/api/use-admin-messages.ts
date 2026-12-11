import {
  useMutation,
  useQueryClient,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';

import { adminKeys } from '@/features/admin/api/admin.keys';
import {
  removeMessageFromCache,
  replaceMessageInCache,
} from '@/features/admin/api/admin-cache';
import { client } from '@/integrations/orpc/orpc.client';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useAdminMessages() {
  return useSuspenseInfiniteQuery(allQueriesOptions.admin.messages());
}

export function useSetMessageResolvedMutation() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: ({ id, resolved }: { id: string; resolved: boolean }) =>
      client.contact.update({ params: { id }, body: { resolved } }),
    onSuccess: message => replaceMessageInCache(queryClient, message),
    onError: () => {
      toast.error(t('admin.messages.update_error'));
      // Puede haberse borrado en otra pestaña.
      void queryClient.invalidateQueries({ queryKey: adminKeys.messages() });
    },
  });
}

export function useDeleteMessageMutation() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (id: string) => client.contact.delete({ params: { id } }),
    onSuccess: (_result, id) => {
      toast.success(t('admin.messages.delete_success'));
      removeMessageFromCache(queryClient, id);
    },
    onError: () => {
      toast.error(t('admin.messages.delete_error'));
      void queryClient.invalidateQueries({ queryKey: adminKeys.messages() });
    },
  });
}
