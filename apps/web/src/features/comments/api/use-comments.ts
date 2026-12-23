import type {
  commentPageSchema,
  toggleCommentLikeOutputSchema,
} from '@logpose/contracts/features/comments/schemas';
import {
  type InfiniteData,
  type QueryClient,
  useMutation,
  useQueryClient,
  useSuspenseInfiniteQuery,
} from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';
import type * as z from 'zod/v4';

import { getSessionUser } from '@/features/auth/api/session-user';
import { commentsKeys } from '@/features/comments/api/comments.keys';
import {
  invalidateProfilePostQueries,
  patchPostInCaches,
} from '@/features/posts/api/posts-cache';
import { uploadPostImages } from '@/features/posts/api/upload-post-images';
import type { CreatePostVariables } from '@/features/posts/api/use-posts';
import { client } from '@/integrations/orpc/orpc.client';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useCommentsInfinite(postId: string, parentId?: string) {
  return useSuspenseInfiniteQuery(
    allQueriesOptions.comments.listInfinite(postId, parentId),
  );
}

/** El post se queda con su nuevo contador y el perfil propio, con sus comentados al día. */
function syncCommentsCount(
  queryClient: QueryClient,
  postId: string,
  commentsCount: number,
) {
  patchPostInCaches(queryClient, postId, { commentsCount });

  const userId = getSessionUser(queryClient)?._id;
  if (userId) {
    invalidateProfilePostQueries(queryClient, userId, ['comments']);
  }
}

export function useCreateCommentMutation(postId: string, parentId?: string) {
  const queryClient = useQueryClient();
  const { t } = useTranslation();

  return useMutation({
    mutationFn: async ({ text, files }: CreatePostVariables) => {
      const images = files?.length ? await uploadPostImages(files) : undefined;
      return client.comments.create({
        params: { id: postId },
        body: { text, images, parentId },
      });
    },
    onError: () => {
      toast.error(t('posts.comment_error'));
    },
    onSuccess: ({ commentsCount }) => {
      syncCommentsCount(queryClient, postId, commentsCount);
      void queryClient.invalidateQueries({
        queryKey: commentsKeys.list(postId),
      });
      toast.success(t('posts.comment_success'));
    },
  });
}

type CommentLike = z.infer<typeof toggleCommentLikeOutputSchema>;

function patchCommentLike(
  queryClient: QueryClient,
  postId: string,
  commentId: string,
  patch: (like: CommentLike) => CommentLike,
) {
  queryClient.setQueriesData<InfiniteData<z.infer<typeof commentPageSchema>>>(
    { queryKey: commentsKeys.list(postId) },
    data =>
      data && {
        ...data,
        pages: data.pages.map(page => ({
          ...page,
          comments: page.comments.map(comment =>
            comment.status === 'visible' && comment._id === commentId
              ? { ...comment, ...patch(comment) }
              : comment,
          ),
        })),
      },
  );
}

/** Aplicarlo dos veces lo deja como estaba: sirve también para deshacer. */
const flipLike = ({ likesCount, userLiked }: CommentLike): CommentLike => ({
  likesCount: likesCount + (userLiked ? -1 : 1),
  userLiked: !userLiked,
});

export function useToggleCommentLikeMutation(postId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (commentId: string) =>
      client.comments.toggleLike({ params: { id: commentId } }),
    onMutate: async commentId => {
      await queryClient.cancelQueries({ queryKey: commentsKeys.list(postId) });
      patchCommentLike(queryClient, postId, commentId, flipLike);
    },
    onError: (_error, commentId) => {
      patchCommentLike(queryClient, postId, commentId, flipLike);
    },
    onSuccess: (like, commentId) => {
      patchCommentLike(queryClient, postId, commentId, () => like);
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
      syncCommentsCount(queryClient, postId, commentsCount);
      toast.success(t('posts.comment_delete_success'));
      // Devuelta: sigue pendiente, con el botón apagado, hasta que sale de la lista.
      return queryClient.invalidateQueries({
        queryKey: commentsKeys.list(postId),
      });
    },
  });
}
