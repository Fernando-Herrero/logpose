import type { commentPublicSchema } from '@logpose/contracts/features/comments/schemas';
import { Flex, Text } from '@radix-ui/themes';
import type { ReactNode } from 'react';
import type * as z from 'zod/v4';

import { useAuthSession } from '@/features/auth/api/use-auth';
import { CommentDeleteButton } from '@/features/comments/ui/comment-delete-button.component';
import { CommentLikeButton } from '@/features/comments/ui/comment-like-button.component';
import { PostAuthorAvatar } from '@/features/posts/ui/post-author-avatar.component';
import { PostAuthorLine } from '@/features/posts/ui/post-author-line.component';
import { PostMediaGrid } from '@/features/posts/ui/post-media-grid.component';

type CommentItemProps = {
  comment: z.infer<typeof commentPublicSchema>;
  postId: string;
  /** Sus acciones y sus respuestas; una respuesta solo lleva el me gusta. */
  children?: ReactNode;
};

export function CommentItem({ comment, postId, children }: CommentItemProps) {
  const { user, isAdmin } = useAuthSession();
  const { _id, author, text, images, createdAt } = comment;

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
          {images.length > 0 ? (
            <PostMediaGrid
              images={images}
              blurred={user?.preferences.timeline.blurMedia}
            />
          ) : null}
          {children ?? (
            <Flex>
              <CommentLikeButton comment={comment} postId={postId} />
            </Flex>
          )}
        </Flex>
        {isAdmin || user?._id === author._id ? (
          <CommentDeleteButton commentId={_id} postId={postId} />
        ) : null}
      </li>
    </Flex>
  );
}
