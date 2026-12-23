import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { notificationsKeys } from '@/features/notifications/api/notifications.keys';
import type { OrpcClient } from '@/integrations/orpc/orpc.client';

// Una vez por minuto, y solo con la pestaña a la vista. La lista también: si no,
// la campana sumaría avisos que la página abierta no enseña.
const refetchInterval = 60_000;

export const getNotificationsQueriesOptions = (client: OrpcClient) => ({
  listInfinite: () =>
    infiniteQueryOptions({
      queryKey: notificationsKeys.list(),
      queryFn: ({ pageParam }) =>
        client.notifications.list({ cursor: pageParam }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
      refetchInterval,
    }),

  unreadCount: () =>
    queryOptions({
      queryKey: notificationsKeys.unreadCount(),
      queryFn: () => client.notifications.unreadCount(),
      refetchInterval,
    }),
});
