import type { userPageSchema } from '@logpose/contracts/features/users/schemas';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type * as z from 'zod/v4';

import { adminKeys } from '@/features/admin/api/admin.keys';

export type AdminUsersInfiniteData = InfiniteData<
  z.infer<typeof userPageSchema>,
  string | undefined
>;

/** El cursor se queda: la API pide «los anteriores a ese id», exista o no. */
export function removeUserFromCaches(queryClient: QueryClient, userId: string) {
  queryClient.setQueriesData<AdminUsersInfiniteData>(
    { queryKey: adminKeys.users() },
    old =>
      old && {
        ...old,
        pages: old.pages.map(page => ({
          ...page,
          users: page.users.filter(user => user._id !== userId),
        })),
      },
  );
}
