import { useTranslation } from 'next-i18next/pages';

import { useWarnUserMutation } from '@/features/admin/moderation/api/use-admin-moderation';
import { AdminReasonDialog } from '@/features/admin/moderation/ui/admin-reason-dialog.component';
import type { PostPublic } from '@/features/posts/posts.types';

type AdminPostWarnDialogProps = {
  post: PostPublic;
  /** «Borrar y avisar»; si no, «Avisar al autor». */
  deletePost: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  restoreFocus: () => void;
};

/** Avisa al autor por un post; en un retweet, al del original, que es de quien es el texto. */
export function AdminPostWarnDialog({
  post,
  deletePost,
  ...dialog
}: AdminPostWarnDialogProps) {
  const { t } = useTranslation();
  const original =
    post.isRetweet && post.originalAuthor && post.retweetOf
      ? { id: post.retweetOf, author: post.originalAuthor }
      : { id: post._id, author: post.userId };
  const warn = useWarnUserMutation(original.author._id);

  return (
    <AdminReasonDialog
      {...dialog}
      trigger={null}
      title={t('admin.warnings.warn_title', {
        username: original.author.username,
      })}
      description={
        deletePost
          ? t('admin.warnings.post_delete_warn_description', {
              username: original.author.username,
            })
          : t('admin.warnings.post_warn_description')
      }
      submitLabel={t(
        deletePost ? 'admin.warnings.post_delete_warn' : 'admin.warnings.warn',
      )}
      submitColor={deletePost ? 'red' : undefined}
      isPending={warn.isPending}
      onSubmit={(reason, close) =>
        warn.mutate(
          {
            reason,
            post: { id: post._id, originalId: original.id, delete: deletePost },
          },
          { onSuccess: close },
        )
      }
    />
  );
}
