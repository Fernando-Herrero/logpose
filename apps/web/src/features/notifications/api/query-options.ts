import { infiniteQueryOptions } from '@tanstack/react-query';

import { notificationsKeys } from '@/features/notifications/api/notifications.keys';
import type { OrpcClient } from '@/integrations/orpc/orpc.client';

export const getNotificationsQueriesOptions = (client: OrpcClient) => ({
  listInfinite: () =>
    infiniteQueryOptions({
      queryKey: notificationsKeys.list(),
      queryFn: ({ pageParam }) =>
        client.notifications.list({ cursor: pageParam }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),
});
