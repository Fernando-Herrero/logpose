import { Card, Flex, Text } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';

import { Icon } from '@/components/icons/icon';
import { useAuthSession } from '@/features/auth/api/use-auth';
import type { PostPublic } from '@/features/posts/posts.types';
import { PostAuthorAvatar } from '@/features/posts/ui/post-author-avatar.component';
import { PostCardActions } from '@/features/posts/ui/post-card-actions.component';
import { PostCardHeader } from '@/features/posts/ui/post-card-header.component';
import { PostMediaGrid } from '@/features/posts/ui/post-media-grid.component';
import { getUserDisplayName } from '@/features/profile/profile.constants';

export type { PostPublic } from '@/features/posts/posts.types';

type PostCardProps = {
  post: PostPublic;
  onDeletePost?: (postId: string) => void;
  isDeleting?: boolean;
};

export function PostCard({
  post,
  onDeletePost,
  isDeleting = false,
}: PostCardProps) {
  const { t } = useTranslation();
  const { user } = useAuthSession();

  // Ajustes › cronología. Sin sesión (o antes de que cargue) se usa el layout normal.
  const timeline = user?.preferences.timeline;
  const isCompact = timeline?.compactMode ?? false;
  const shouldBlurMedia = timeline?.blurMedia ?? false;

  const contentAuthor =
    post.isRetweet && post.originalAuthor ? post.originalAuthor : post.userId;
  const isPublishing = post._id.startsWith('optimistic-');
  const isPending = isPublishing || isDeleting;
  const interactionPostId =
    post.isRetweet && post.retweetOf ? post.retweetOf : post._id;
  const retweeterHref = `/dashboard/users/${post.userId._id}`;
  const retweeterName = getUserDisplayName(post.userId);

  return (
    <Card
      asChild
      className={`card transition-opacity ${
        isCompact ? 'post-card--compact p-2.5' : 'p-4'
      } ${isPending ? 'opacity-85' : ''}`}
    >
      <article>
        {post.isRetweet ? (
          <Flex
            align="center"
            gap="1"
            className="text-foreground/55 mb-2 text-xs"
          >
            <Icon.Repeat className="shrink-0 text-green-400/80" />
            {user?._id === post.userId._id ? (
              <Text as="span" size="1">
                {t('posts.retweeted_by_you')}
              </Text>
            ) : (
              <Text as="span" size="1">
                <Link
                  href={retweeterHref}
                  className="text-highlight/90 font-medium underline-offset-2 hover:underline"
                >
                  {retweeterName}
                </Link>{' '}
                {t('posts.retweeted')}
              </Text>
            )}
          </Flex>
        ) : null}

        <Flex gap="3" align="start">
          <PostAuthorAvatar author={contentAuthor} />

          <Flex direction="column" gap="2" className="min-w-0 flex-1">
            <PostCardHeader
              post={post}
              author={contentAuthor}
              isPublishing={isPublishing}
              isDeleting={isDeleting}
              onDeletePost={onDeletePost}
            />

            <Text
              as="p"
              size="2"
              className="text-foreground/90 whitespace-pre-wrap"
            >
              {post.text}
            </Text>

            {post.images?.length ? (
              <PostMediaGrid images={post.images} blurred={shouldBlurMedia} />
            ) : null}

            <PostCardActions
              post={post}
              interactionPostId={interactionPostId}
              isPublishing={isPublishing}
              isDeleting={isDeleting}
            />
          </Flex>
        </Flex>
      </article>
    </Card>
  );
}
