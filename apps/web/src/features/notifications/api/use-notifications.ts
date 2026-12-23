import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useNotificationsInfinite() {
  return useSuspenseInfiniteQuery(
    allQueriesOptions.notifications.listInfinite(),
  );
}
