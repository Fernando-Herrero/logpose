import { useSuspenseQuery } from '@tanstack/react-query';

import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useAdminModeration(userId: string) {
  return useSuspenseQuery(allQueriesOptions.admin.moderation(userId));
}
