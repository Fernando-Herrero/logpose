import { infiniteQueryOptions } from '@tanstack/react-query';

import { commentsKeys } from '@/features/comments/api/comments.keys';
import type { OrpcClient } from '@/integrations/orpc/orpc.client';

export const getCommentsQueriesOptions = (client: OrpcClient) => ({
  listInfinite: (postId: string) =>
    infiniteQueryOptions({
      queryKey: commentsKeys.list(postId),
      queryFn: ({ pageParam }) =>
        client.comments.list({
          params: { id: postId },
          query: { cursor: pageParam },
        }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),
});
