import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useAdminUsers(search: string) {
  return useSuspenseInfiniteQuery(allQueriesOptions.admin.users(search));
}
