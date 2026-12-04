import type { contactMessageSchema } from '@logpose/contracts/features/contact/schemas';
import type {
  InferDataFromTag,
  InfiniteData,
  QueryClient,
} from '@tanstack/react-query';
import type * as z from 'zod/v4';

import { adminKeys } from '@/features/admin/api/admin.keys';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

const queries = allQueriesOptions.admin;

type AdminMessage = z.infer<typeof contactMessageSchema>;
/** Una entrada por búsqueda: se cambian todas con `setQueriesData`, que no lee el tipo de la clave. */
type AdminUsersData = InferDataFromTag<
  unknown,
  ReturnType<typeof queries.users>['queryKey']
>;

/** El cursor de cada página se queda: la API pide «los anteriores a ese id», exista o no. */
function mapPages<TPage>(
  old: InfiniteData<TPage> | undefined,
  update: (page: TPage) => TPage,
) {
  return old && { ...old, pages: old.pages.map(update) };
}

export function removeUserFromCaches(queryClient: QueryClient, userId: string) {
  queryClient.setQueriesData<AdminUsersData>(
    { queryKey: adminKeys.users() },
    old =>
      mapPages(old, page => ({
        ...page,
        users: page.users.filter(user => user._id !== userId),
      })),
  );
}

function updateMessages(
  queryClient: QueryClient,
  update: (messages: AdminMessage[]) => AdminMessage[],
) {
  queryClient.setQueryData(queries.messages().queryKey, old =>
    mapPages(old, page => ({ ...page, messages: update(page.messages) })),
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

/** También marca el contador de la pestaña como viejo. */
export function removeFailedNotificationFromCache(
  queryClient: QueryClient,
  notificationId: string,
) {
  queryClient.setQueryData(queries.failedNotifications().queryKey, old =>
    mapPages(old, page => ({
      ...page,
      notifications: page.notifications.filter(
        notification => notification._id !== notificationId,
      ),
    })),
  );
  void queryClient.invalidateQueries({
    queryKey: queries.failedNotificationCount().queryKey,
  });
}
