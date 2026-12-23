import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';

import { patchPostInCaches } from '@/features/posts/api/posts-cache';
import { client } from '@/integrations/orpc/orpc.client';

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
      toast.success(t('posts.comment_success'));
    },
  });
}
