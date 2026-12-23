import {
  useMutation,
  useQuery,
  useQueryClient,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query';

import { client } from '@/integrations/orpc/orpc.client';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useNotificationsInfinite() {
  return useSuspenseInfiniteQuery(
    allQueriesOptions.notifications.listInfinite(),
  );
}

/** Sin suspense: la campana sale ya y el número llega después. */
export function useUnreadNotificationCount() {
  return useQuery(allQueriesOptions.notifications.unreadCount());
}

/** No toca la lista: las nuevas siguen resaltadas mientras se leen. */
export function useMarkNotificationsReadMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (upTo: string) => client.notifications.markRead({ upTo }),
    onSuccess: unread => {
      queryClient.setQueryData(
        allQueriesOptions.notifications.unreadCount().queryKey,
        unread,
      );
    },
  });
}
