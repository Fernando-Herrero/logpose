import type { commentPublicSchema } from '@logpose/contracts/features/comments/schemas';
import { Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { toast } from 'sonner';
import type * as z from 'zod/v4';

import { Icon } from '@/components/icons/icon';
import { useAuthSession } from '@/features/auth/api/use-auth';
import { useToggleCommentLikeMutation } from '@/features/comments/api/use-comments';

type CommentLikeButtonProps = {
  comment: z.infer<typeof commentPublicSchema>;
  postId: string;
};

export function CommentLikeButton({ comment, postId }: CommentLikeButtonProps) {
  const { t } = useTranslation();
  const { user } = useAuthSession();
  const toggleLike = useToggleCommentLikeMutation(postId);

  return (
    <button
      type="button"
      aria-pressed={comment.userLiked}
      disabled={toggleLike.isPending}
      onClick={() =>
        user
          ? toggleLike.mutate(comment._id)
          : toast.message(t('posts.login_to_interact'))
      }
      className="text-foreground/70 hover:text-highlight flex items-center gap-1 self-start transition disabled:opacity-50"
    >
      {comment.userLiked ? (
        <Icon.HeartFill className="text-red-400" />
      ) : (
        <Icon.Heart />
      )}
      <Text as="span" className="sr-only">
        {t('posts.like_action')}
      </Text>
      <Text as="span" size="1">
        {comment.likesCount}
      </Text>
    </button>
  );
}
