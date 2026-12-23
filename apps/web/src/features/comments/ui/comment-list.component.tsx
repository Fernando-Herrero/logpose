import { Button, Flex, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

import { useCommentsInfinite } from '@/features/comments/api/use-comments';
import { CommentItem } from '@/features/comments/ui/comment-item.component';
import { CommentReplies } from '@/features/comments/ui/comment-replies.component';

const HIDDEN_LABEL_KEYS = {
  deleted: 'posts.comment_deleted',
  suspended: 'posts.comment_suspended',
} as const;

type CommentListProps = {
  postId: string;
  /** Con él, lista las respuestas a ese comentario. */
  parentId?: string;
};

export function CommentList({ postId, parentId }: CommentListProps) {
  const { t } = useTranslation();
  const { data, fetchNextPage, hasNextPage, isFetchingNextPage } =
    useCommentsInfinite(postId, parentId);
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
        {comments.map(comment => {
          const replies = parentId ? null : (
            <CommentReplies comment={comment} postId={postId} />
          );

          return comment.status === 'visible' ? (
            <CommentItem key={comment._id} comment={comment} postId={postId}>
              {replies}
            </CommentItem>
          ) : (
            // El margen es el hueco del avatar: sin él, sus respuestas parecen comentarios.
            <Flex
              key={comment._id}
              asChild
              direction="column"
              gap="2"
              py="4"
              className="pl-11 sm:pl-15"
            >
              <li>
                <Text as="p" size="2" color="gray">
                  {t(HIDDEN_LABEL_KEYS[comment.status])}
                </Text>
                {replies}
              </li>
            </Flex>
          );
        })}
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
          {t(parentId ? 'posts.replies_load_more' : 'posts.comments_load_more')}
        </Button>
      ) : null}
    </Flex>
  );
}
