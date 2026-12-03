import type {
  contactMessagePageSchema,
  contactMessageSchema,
} from '@logpose/contracts/features/contact/schemas';
import type { userPageSchema } from '@logpose/contracts/features/users/schemas';
import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import type * as z from 'zod/v4';

import { adminKeys } from '@/features/admin/api/admin.keys';

export type AdminUsersInfiniteData = InfiniteData<
  z.infer<typeof userPageSchema>,
  string | undefined
>;

export type AdminMessagesInfiniteData = InfiniteData<
  z.infer<typeof contactMessagePageSchema>,
  string | undefined
>;

type AdminMessage = z.infer<typeof contactMessageSchema>;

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

function updateMessages(
  queryClient: QueryClient,
  update: (messages: AdminMessage[]) => AdminMessage[],
) {
  queryClient.setQueryData<AdminMessagesInfiniteData>(
    adminKeys.messages(),
    old =>
      old && {
        ...old,
        pages: old.pages.map(page => ({
          ...page,
          messages: update(page.messages),
        })),
      },
  );
}

export function replaceMessageInCache(
  queryClient: QueryClient,
  message: AdminMessage,
) {
  updateMessages(queryClient, messages =>
    messages.map(old => (old._id === message._id ? message : old)),
  );
}

export function removeMessageFromCache(
  queryClient: QueryClient,
  messageId: string,
) {
  updateMessages(queryClient, messages =>
    messages.filter(message => message._id !== messageId),
  );
}
