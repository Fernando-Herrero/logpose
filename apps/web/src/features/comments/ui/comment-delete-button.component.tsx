import { TrashIcon } from '@phosphor-icons/react';
import { IconButton } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useRef, useState } from 'react';

import { useDeleteCommentMutation } from '@/features/comments/api/use-comments';
import { PostDeleteDialog } from '@/features/posts/ui/post-delete-dialog.component';

type CommentDeleteButtonProps = { commentId: string; postId: string };

export function CommentDeleteButton({
  commentId,
  postId,
}: CommentDeleteButtonProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const deleteComment = useDeleteCommentMutation(postId);

  return (
    <>
      <IconButton
        ref={triggerRef}
        type="button"
        size="1"
        variant="ghost"
        color="gray"
        highContrast
        aria-label={t('posts.comment_delete')}
        disabled={deleteComment.isPending}
        className="text-foreground/60"
        onClick={() => setOpen(true)}
      >
        <TrashIcon size={16} aria-hidden />
      </IconButton>
      <PostDeleteDialog
        title={t('posts.comment_delete_title')}
        description={t('posts.comment_delete_description')}
        open={open}
        onOpenChange={setOpen}
        onConfirm={() => deleteComment.mutate(commentId)}
        triggerRef={triggerRef}
      />
    </>
  );
}
