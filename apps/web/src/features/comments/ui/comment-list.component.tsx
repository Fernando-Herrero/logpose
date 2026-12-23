import { Button, Flex, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

import { useCommentsInfinite } from '@/features/comments/api/use-comments';
import { CommentItem } from '@/features/comments/ui/comment-item.component';

export function CommentList({ postId }: { postId: string }) {
  const { t } = useTranslation();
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
          <CommentItem key={comment._id} comment={comment} postId={postId} />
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
