import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { adminKeys } from '@/features/admin/api/admin.keys';
import type { OrpcClient } from '@/integrations/orpc/orpc.client';

export const getAdminQueriesOptions = (client: OrpcClient) => ({
  users: (search: string) =>
    infiniteQueryOptions({
      queryKey: adminKeys.userList(search),
      queryFn: ({ pageParam }) =>
        client.users.list({ search: search || undefined, cursor: pageParam }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),
  moderation: (userId: string) =>
    queryOptions({
      queryKey: adminKeys.moderation(userId),
      queryFn: () => client.moderation.get({ params: { id: userId } }),
    }),
  messages: () =>
    infiniteQueryOptions({
      queryKey: adminKeys.messages(),
      queryFn: ({ pageParam }) => client.contact.list({ cursor: pageParam }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),
  failedNotifications: () =>
    infiniteQueryOptions({
      queryKey: adminKeys.failedNotificationList(),
      queryFn: ({ pageParam }) =>
        client.notifications.failed.list({ cursor: pageParam }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),
  failedNotificationCount: () =>
    queryOptions({
      queryKey: adminKeys.failedNotificationCount(),
      queryFn: () => client.notifications.failed.count(),
    }),
});
