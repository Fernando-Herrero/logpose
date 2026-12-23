import { Flex, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

import type { PostPublic } from '@/features/posts/posts.types';
import { PostAuthorLine } from '@/features/posts/ui/post-author-line.component';
import { PostCardMenu } from '@/features/posts/ui/post-card-menu.component';

type PostCardHeaderProps = {
  post: PostPublic;
  author: PostPublic['userId'];
  isPublishing: boolean;
  isDeleting: boolean;
  onDeletePost?: (postId: string) => void;
};

export function PostCardHeader({
  post,
  author,
  isPublishing,
  isDeleting,
  onDeletePost,
}: PostCardHeaderProps) {
  const { t } = useTranslation();

  return (
    <Flex align="start" justify="between" gap="2" className="min-w-0">
      <PostAuthorLine author={author} createdAt={post.createdAt}>
        {isPublishing ? (
          <>
            <Text as="span" size="1" color="gray">
              ·
            </Text>
            <Text as="span" size="1" color="amber">
              {t('posts.pending_publish')}
            </Text>
          </>
        ) : null}
        {isDeleting ? (
          <>
            <Text as="span" size="1" color="gray">
              ·
            </Text>
            <Text as="span" size="1" color="amber">
              {t('posts.pending_delete')}
            </Text>
          </>
        ) : null}
      </PostAuthorLine>
      {!isPublishing && !isDeleting ? (
        <PostCardMenu post={post} onDeletePost={onDeletePost} />
      ) : null}
    </Flex>
  );
}
