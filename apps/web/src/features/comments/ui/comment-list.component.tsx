import { Button, Flex, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

import { useAuthSession } from '@/features/auth/api/use-auth';
import { useCommentsInfinite } from '@/features/comments/api/use-comments';
import { CommentDeleteButton } from '@/features/comments/ui/comment-delete-button.component';
import { CommentLikeButton } from '@/features/comments/ui/comment-like-button.component';
import { PostAuthorAvatar } from '@/features/posts/ui/post-author-avatar.component';
import { PostAuthorLine } from '@/features/posts/ui/post-author-line.component';

export function CommentList({ postId }: { postId: string }) {
  const { t } = useTranslation();
  const { user, isAdmin } = useAuthSession();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useCommentsInfinite(postId);
  const comments = data.pages.flatMap(page => page.comments);

  if (comments.length === 0) {
    return (
      <Text as="p" size="2" color="gray">
        {t('posts.comments_empty')}
      </Text>
    );
  }

  return (
    <Flex direction="column" gap="4">
      <ul className="divide-highlight/15 m-0 list-none divide-y p-0">
        {comments.map(comment => (
          <Flex key={comment._id} asChild gap="3" align="start" py="4">
            <li>
              <PostAuthorAvatar author={comment.author} />
              <Flex direction="column" gap="2" className="min-w-0 flex-1">
                <PostAuthorLine
                  author={comment.author}
                  createdAt={comment.createdAt}
                />
                <Text
                  as="p"
                  size="2"
                  className="text-foreground/90 wrap-anywhere whitespace-pre-wrap"
                >
                  {comment.text}
                </Text>
                <CommentLikeButton comment={comment} postId={postId} />
              </Flex>
              {isAdmin || user?._id === comment.author._id ? (
                <CommentDeleteButton commentId={comment._id} postId={postId} />
              ) : null}
            </li>
          </Flex>
        ))}
      </ul>
      {hasNextPage ? (
        <Button
          type="button"
          variant="outline"
          color="gray"
          className="self-center"
          loading={isFetchingNextPage}
          onClick={() => void fetchNextPage()}
        >
          {t('posts.comments_load_more')}
        </Button>
      ) : null}
    </Flex>
  );
}
