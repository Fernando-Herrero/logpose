import {
  useMutation,
  useQueryClient,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';

import { commentsKeys } from '@/features/comments/api/comments.keys';
import { patchPostInCaches } from '@/features/posts/api/posts-cache';
import { client } from '@/integrations/orpc/orpc.client';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useCommentsInfinite(postId: string) {
  return useSuspenseInfiniteQuery(
    allQueriesOptions.comments.listInfinite(postId),
  );
}

export function useCreateCommentMutation(postId: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (text: string) =>
      client.comments.create({ params: { id: postId }, body: { text } }),
    onError: () => {
      toast.error(t('posts.comment_error'));
    },
    onSuccess: ({ commentsCount }) => {
      patchPostInCaches(queryClient, postId, { commentsCount });
      void queryClient.invalidateQueries({
        queryKey: commentsKeys.list(postId),
      });
      toast.success(t('posts.comment_success'));
    },
  });
}

export function useDeleteCommentMutation(postId: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: (commentId: string) =>
      client.comments.delete({ params: { id: commentId } }),
    onError: () => {
      toast.error(t('posts.comment_delete_error'));
    },
    onSuccess: ({ commentsCount }) => {
      patchPostInCaches(queryClient, postId, { commentsCount });
      toast.success(t('posts.comment_delete_success'));
      // Devuelta: sigue pendiente, con el botón apagado, hasta que sale de la lista.
      return queryClient.invalidateQueries({
        queryKey: commentsKeys.list(postId),
      });
    },
  });
}
