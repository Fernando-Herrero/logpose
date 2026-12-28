import { getAdminQueriesOptions } from '@/features/admin/api/query-options';
import { getAuthQueriesOptions } from '@/features/auth/api/query-options';
import { getCardsQueriesOptions } from '@/features/cards/api/query-options';
import { getCommentsQueriesOptions } from '@/features/comments/api/query-options';
import { getNotificationsQueriesOptions } from '@/features/notifications/api/query-options';
import { getPostsQueriesOptions } from '@/features/posts/api/query-options';
import { getProfileQueriesOptions } from '@/features/profile/api/query-options';
import { getSerieQueriesOptions } from '@/features/serie/api/query-options';
import { client, type OrpcClient } from '@/integrations/orpc/orpc.client';

export const getAllQueriesOptions = (client: OrpcClient) => ({
  auth: getAuthQueriesOptions(client),
  serie: getSerieQueriesOptions(client),
  cards: getCardsQueriesOptions(client),
  profile: getProfileQueriesOptions(client),
  posts: getPostsQueriesOptions(client),
  comments: getCommentsQueriesOptions(client),
  notifications: getNotificationsQueriesOptions(client),
  admin: getAdminQueriesOptions(client),
});

export const allQueriesOptions = getAllQueriesOptions(client);
