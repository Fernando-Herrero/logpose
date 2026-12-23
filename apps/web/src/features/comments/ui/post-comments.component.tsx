import { Box, Heading } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { Suspense, useId } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { CommentList } from '@/features/comments/ui/comment-list.component';
import { CreateCommentForm } from '@/features/comments/ui/create-comment-form.component';
import { PostCardSkeleton } from '@/features/posts/ui/post-card-skeleton.component';

export function PostComments({ postId }: { postId: string }) {
  const { t } = useTranslation();
  const headingId = useId();

  return (
    <Box asChild mt="6">
      <section aria-labelledby={headingId}>
        <Heading
          id={headingId}
          as="h2"
          size="5"
          mb="4"
          className="font-one-piece text-highlight tracking-wide"
        >
          {t('posts.comments_label')}
        </Heading>
        <Box mb="6">
          <CreateCommentForm postId={postId} />
        </Box>
        <ErrorBoundary FallbackComponent={QueryErrorFallback}>
          <Suspense fallback={<PostCardSkeleton />}>
            <CommentList postId={postId} />
          </Suspense>
        </ErrorBoundary>
      </section>
    </Box>
  );
}
