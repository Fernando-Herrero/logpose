import {
  useMutation,
  useQueryClient,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';

import {
  removeMessageFromCache,
  replaceMessageInCache,
} from '@/features/admin/api/admin-cache';
import { client } from '@/integrations/orpc/orpc.client';
import { getOrpcErrorCode } from '@/integrations/orpc/orpc-error';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useAdminMessages() {
  return useSuspenseInfiniteQuery(allQueriesOptions.admin.messages());
}

/** `focusTitle`: si el mensaje ya se borró en otra pestaña, su fila desaparece con el botón pulsado. */
export function useSetMessageResolvedMutation(focusTitle: () => void) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: ({ id, resolved }: { id: string; resolved: boolean }) =>
      client.contact.update({ params: { id }, body: { resolved } }),
    onSuccess: message => replaceMessageInCache(queryClient, message),
    onError: (error, { id }) => {
      if (getOrpcErrorCode(error) !== 'CONTACT_MESSAGE_NOT_FOUND') {
        toast.error(t('admin.messages.update_error'));
        return;
      }

      toast.message(t('admin.messages.already_deleted'));
      removeMessageFromCache(queryClient, id);
      focusTitle();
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
    onError: (error, id) => {
      if (getOrpcErrorCode(error) !== 'CONTACT_MESSAGE_NOT_FOUND') {
        toast.error(t('admin.messages.delete_error'));
        return;
      }

      toast.message(t('admin.messages.already_deleted'));
      removeMessageFromCache(queryClient, id);
    },
  });
}
