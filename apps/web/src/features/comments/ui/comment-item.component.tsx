import type { commentPublicSchema } from '@logpose/contracts/features/comments/schemas';
import { Flex, Text } from '@radix-ui/themes';
import type { ReactNode } from 'react';
import type * as z from 'zod/v4';

import { useAuthSession } from '@/features/auth/api/use-auth';
import { CommentDeleteButton } from '@/features/comments/ui/comment-delete-button.component';
import { CommentLikeButton } from '@/features/comments/ui/comment-like-button.component';
import { PostAuthorAvatar } from '@/features/posts/ui/post-author-avatar.component';
import { PostAuthorLine } from '@/features/posts/ui/post-author-line.component';

type CommentItemProps = {
  comment: z.infer<typeof commentPublicSchema>;
  postId: string;
  /** Sus respuestas; una respuesta no lleva. */
  children?: ReactNode;
};

export function CommentItem({ comment, postId, children }: CommentItemProps) {
  const { user, isAdmin } = useAuthSession();
  const { _id, author, text, createdAt } = comment;

  return (
    <Flex asChild gap="3" align="start" py="4">
      <li>
        <PostAuthorAvatar author={author} />
        <Flex direction="column" gap="2" className="min-w-0 flex-1">
          <PostAuthorLine author={author} createdAt={createdAt} />
          <Text
            as="p"
            size="2"
            className="text-foreground/90 wrap-anywhere whitespace-pre-wrap"
          >
            {text}
          </Text>
          <CommentLikeButton comment={comment} postId={postId} />
          {children}
        </Flex>
        {isAdmin || user?._id === author._id ? (
          <CommentDeleteButton commentId={_id} postId={postId} />
        ) : null}
      </li>
    </Flex>
  );
}
