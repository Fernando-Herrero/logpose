import type { commentPageSchema } from '@logpose/contracts/features/comments/schemas';
import { Button, Flex, Spinner } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { Suspense, useRef, useState } from 'react';
import { ErrorBoundary } from 'react-error-boundary';
import type * as z from 'zod/v4';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { useAuthSession } from '@/features/auth/api/use-auth';
import { CommentLikeButton } from '@/features/comments/ui/comment-like-button.component';
import { CommentList } from '@/features/comments/ui/comment-list.component';
import { CreateCommentForm } from '@/features/comments/ui/create-comment-form.component';

type CommentRepliesProps = {
  comment: z.infer<typeof commentPageSchema>['comments'][number];
  postId: string;
};

export function CommentReplies({ comment, postId }: CommentRepliesProps) {
  const { t } = useTranslation();
  const { user } = useAuthSession();
  const [isReplying, setIsReplying] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const replyButtonRef = useRef<HTMLButtonElement>(null);
  const { _id, status, repliesCount } = comment;

  function handleCreated() {
    setIsReplying(false);
    setIsExpanded(true);
    // El formulario se quita: sin esto, el foco del teclado se pierde.
    replyButtonRef.current?.focus();
  }

  return (
    <>
      <Flex align="center" gap="3">
        {comment.status === 'visible' ? (
          <CommentLikeButton comment={comment} postId={postId} />
        ) : null}
        {user && status === 'visible' ? (
          <Button
            ref={replyButtonRef}
            type="button"
            size="1"
            variant="ghost"
            color="gray"
            aria-expanded={isReplying}
            onClick={() => setIsReplying(!isReplying)}
          >
            {t('posts.reply_action')}
          </Button>
        ) : null}
        {repliesCount > 0 ? (
          <Button
            type="button"
            size="1"
            variant="ghost"
            color="gray"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded
              ? t('posts.replies_hide')
              : t('posts.replies_show', { count: repliesCount })}
          </Button>
        ) : null}
      </Flex>
      {isReplying ? (
        <CreateCommentForm
          postId={postId}
          parentId={_id}
          onCreated={handleCreated}
        />
      ) : null}
      {isExpanded && repliesCount > 0 ? (
        <ErrorBoundary FallbackComponent={QueryErrorFallback}>
          <Suspense fallback={<Spinner />}>
            <CommentList postId={postId} parentId={_id} />
          </Suspense>
        </ErrorBoundary>
      ) : null}
    </>
  );
}
