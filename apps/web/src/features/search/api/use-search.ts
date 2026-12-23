import { useSuspenseInfiniteQuery } from '@tanstack/react-query';

import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useSearchUsers(search: string) {
  return useSuspenseInfiniteQuery(
    allQueriesOptions.profile.searchInfinite(search),
  );
}

export function useSearchPosts(search: string) {
  return useSuspenseInfiniteQuery(
    allQueriesOptions.posts.searchInfinite(search),
  );
}
