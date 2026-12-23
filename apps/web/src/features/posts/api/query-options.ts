import {
  POST_FEED_PAGE_SIZE,
  type PostCursor,
} from '@logpose/contracts/common/post.schemas';
import type { PostFeed } from '@logpose/contracts/features/posts/schemas';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { postsKeys } from '@/features/posts/api/posts.keys';
import type { OrpcClient } from '@/integrations/orpc/orpc.client';
import { getOrpcErrorCode } from '@/integrations/orpc/orpc-error';

export const getPostsQueriesOptions = (client: OrpcClient) => ({
  feedInfinite: (feed: PostFeed) =>
    infiniteQueryOptions({
      queryKey: postsKeys.feed(feed),
      queryFn: ({ pageParam }) =>
        client.posts.list({
          feed,
          limit: POST_FEED_PAGE_SIZE,
          cursor: pageParam,
        }),
      initialPageParam: undefined as PostCursor | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),

  searchInfinite: (search: string) =>
    infiniteQueryOptions({
      queryKey: postsKeys.search(search),
      queryFn: ({ pageParam }) =>
        client.posts.search({
          search,
          limit: POST_FEED_PAGE_SIZE,
          cursor: pageParam,
        }),
      initialPageParam: undefined as PostCursor | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),

  /** `null` si no existe o el viewer no puede verlo: la página lo cuenta, no es un fallo. */
  detail: (postId: string) =>
    queryOptions({
      queryKey: postsKeys.detail(postId),
      queryFn: () =>
        client.posts.get({ params: { id: postId } }).catch((error: unknown) => {
          if (getOrpcErrorCode(error) === 'POST_NOT_FOUND') return null;
          throw error;
        }),
    }),
});
