import { infiniteQueryOptions } from '@tanstack/react-query';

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
  messages: () =>
    infiniteQueryOptions({
      queryKey: adminKeys.messages(),
      queryFn: ({ pageParam }) => client.contact.list({ cursor: pageParam }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),
});
