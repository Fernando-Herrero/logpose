import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';

import { client } from '@/integrations/orpc/orpc.client';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useAccountNotices() {
  return useQuery(allQueriesOptions.auth.notices());
}

/** Marca vistas hasta la más nueva enseñada: una que llegue mientras tanto se queda. */
export function useAcknowledgeNoticesMutation() {
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { queryKey } = allQueriesOptions.auth.notices();

  return useMutation({
    mutationFn: (upTo: string) =>
      client.moderation.acknowledgeNotices({ upTo }),
    // Como el servidor: un ObjectId en hexadecimal ordena por fecha de creación.
    onSuccess: (_, upTo) => {
      queryClient.setQueryData(queryKey, data =>
        data ? { notices: data.notices.filter(n => n._id > upTo) } : data,
      );
    },
    onError: () => toast.error(t('dashboard.notices.acknowledge_error')),
  });
}
