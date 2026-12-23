import {
  POST_FEED_PAGE_SIZE,
  type PostCursor,
} from '@logpose/contracts/common/post.schemas';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';

import { profileKeys } from '@/features/profile/api/profile.keys';
import type { ProfilePostsTab } from '@/features/profile/profile.types';
import type { OrpcClient } from '@/integrations/orpc/orpc.client';

export const getProfileQueriesOptions = (client: OrpcClient) => ({
  byId: (userId: string) =>
    queryOptions({
      queryKey: profileKeys.byId(userId),
      queryFn: () =>
        client.users.getById({
          params: { id: userId },
        }),
    }),

  stats: (userId: string) =>
    queryOptions({
      queryKey: profileKeys.stats(userId),
      queryFn: () =>
        client.users.getStats({
          params: { id: userId },
        }),
    }),

  ranking: () =>
    queryOptions({
      queryKey: profileKeys.ranking(),
      queryFn: () => client.users.ranking(),
    }),

  searchInfinite: (search: string) =>
    infiniteQueryOptions({
      queryKey: profileKeys.search(search),
      queryFn: ({ pageParam }) =>
        client.users.search({ search, cursor: pageParam }),
      initialPageParam: undefined as string | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),

  followers: (userId: string) =>
    queryOptions({
      queryKey: profileKeys.followers(userId),
      queryFn: () =>
        client.users.getFollowers({
          params: { id: userId },
        }),
    }),

  following: (userId: string) =>
    queryOptions({
      queryKey: profileKeys.following(userId),
      queryFn: () =>
        client.users.getFollowing({
          params: { id: userId },
        }),
    }),

  postsTab: (userId: string, tab: ProfilePostsTab) =>
    infiniteQueryOptions({
      queryKey: profileKeys.postsTab(userId, tab),
      queryFn: ({ pageParam }) => {
        const input = {
          params: { id: userId },
          query: { limit: POST_FEED_PAGE_SIZE, cursor: pageParam },
        };

        switch (tab) {
          case 'posts':
            return client.users.getPosts(input);
          case 'liked':
            return client.users.getLikedPosts(input);
          case 'bookmarked':
            return client.users.getBookmarkedPosts(input);
          case 'comments':
            return client.users.getCommentedPosts(input);
        }
      },
      initialPageParam: undefined as PostCursor | undefined,
      getNextPageParam: lastPage => lastPage.nextCursor ?? undefined,
    }),
});
