import { Box, Heading, Text } from '@radix-ui/themes';
import Link from 'next/link';
import Router from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { Icon } from '@/components/icons/icon';
import { CreateCommentForm } from '@/features/comments/ui/create-comment-form.component';
import { useDeletePostMutation, usePost } from '@/features/posts/api/use-posts';
import { PostCard } from '@/features/posts/ui/post-card.component';
import { PostCardSkeleton } from '@/features/posts/ui/post-card-skeleton.component';

const COMMUNITY_HREF = '/dashboard/community';

function PostDetail({ postId }: { postId: string }) {
  const { t } = useTranslation();
  const { data: post } = usePost(postId);
  const deletePost = useDeletePostMutation();

  if (!post) {
    return (
      <Text as="p" color="gray">
        {t('posts.not_found')}
      </Text>
    );
  }

  return (
    <>
      <PostCard
        post={post}
        onDeletePost={() =>
          deletePost.mutate(postId, {
            onSuccess: () => void Router.replace(COMMUNITY_HREF),
          })
        }
        isDeleting={deletePost.isPending}
      />
      <CreateCommentForm postId={postId} />
    </>
  );
}

export default function PostPageContent({ postId }: { postId: string }) {
  const { t } = useTranslation();

  return (
    <Box className="mx-auto max-w-2xl pb-24">
      <Link
        href={COMMUNITY_HREF}
        className="text-highlight/80 hover:text-highlight mb-4 inline-flex items-center gap-1 text-sm underline-offset-2 hover:underline"
      >
        <Icon.CaretLeft />
        {t('posts.detail_back')}
      </Link>
      <Heading
        as="h1"
        size="6"
        mb="4"
        className="font-one-piece text-highlight tracking-wide"
      >
        {t('posts.detail_title')}
      </Heading>
      <ErrorBoundary key={postId} FallbackComponent={QueryErrorFallback}>
        <Suspense fallback={<PostCardSkeleton />}>
          <PostDetail postId={postId} />
        </Suspense>
      </ErrorBoundary>
    </Box>
  );
}
