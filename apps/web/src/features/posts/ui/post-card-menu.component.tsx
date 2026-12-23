import { DotsThreeIcon } from '@phosphor-icons/react';
import { DropdownMenu, IconButton } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { useRef, useState } from 'react';

import { AdminPostWarnDialog } from '@/features/admin/moderation/ui/admin-post-warn-dialog.component';
import { useAuthSession } from '@/features/auth/api/use-auth';
import type { PostPublic } from '@/features/posts/posts.types';
import { PostDeleteDialog } from '@/features/posts/ui/post-delete-dialog.component';
import { useSetFollowingMutation } from '@/features/profile/api/use-profile';

/** `kind` se queda al cerrar: así el diálogo no cambia de texto mientras se va. */
type MenuDialog = { kind: 'delete' | 'warn' | 'delete_warn'; open: boolean };

type PostCardMenuProps = {
  post: PostPublic;
  onDeletePost?: (postId: string) => void;
};

export function PostCardMenu({ post, onDeletePost }: PostCardMenuProps) {
  const { t } = useTranslation();
  const { user, isAdmin } = useAuthSession();
  const setFollowing = useSetFollowingMutation();
  const [dialog, setDialog] = useState<MenuDialog>({
    kind: 'delete',
    open: false,
  });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const setDialogOpen = (open: boolean) => setDialog({ ...dialog, open });
  const openDialog = (kind: MenuDialog['kind']) =>
    setDialog({ kind, open: true });

  if (!user) {
    return null;
  }

  // A una suspendida no se la sigue ni se la avisa: la API lo rechaza.
  const { _id: contentAuthorId, isActive: isAuthorActive } =
    post.isRetweet && post.originalAuthor ? post.originalAuthor : post.userId;
  const isContentAuthor = user._id === contentAuthorId;
  const isFollowing = user.following.includes(contentAuthorId);
  // En un retweet se borra el original, que se lleva sus retweets (como Twitter).
  const canDelete = isContentAuthor || isAdmin;
  const showAuthorActions = !isContentAuthor;
  // Al admin no se le avisa, y es el único: basta con que el post no sea suyo.
  const canWarn = isAdmin && !isContentAuthor;
  const isOptimistic = post._id.startsWith('optimistic-');
  const isBusy = setFollowing.isPending;

  if (!showAuthorActions && !(canDelete && onDeletePost)) {
    return null;
  }

  function handleDelete() {
    if (isOptimistic || !onDeletePost) {
      return;
    }

    onDeletePost(post.isRetweet && post.retweetOf ? post.retweetOf : post._id);
  }

  return (
    <>
      <DropdownMenu.Root>
        <DropdownMenu.Trigger>
          <IconButton
            ref={triggerRef}
            type="button"
            size="1"
            variant="ghost"
            color="gray"
            highContrast
            aria-label={t('posts.menu_label')}
            disabled={isBusy}
            className="text-foreground/60"
          >
            <DotsThreeIcon size={20} weight="bold" aria-hidden />
          </IconButton>
        </DropdownMenu.Trigger>
        <DropdownMenu.Content align="end" sideOffset={4} highContrast>
          {showAuthorActions ? (
            <>
              <DropdownMenu.Item asChild>
                <Link href={`/dashboard/users/${contentAuthorId}`}>
                  {t('posts.menu_view_profile')}
                </Link>
              </DropdownMenu.Item>
              {isAuthorActive ? (
                <DropdownMenu.Item
                  disabled={isBusy}
                  onSelect={() =>
                    setFollowing.mutate({
                      targetUserId: contentAuthorId,
                      following: !isFollowing,
                    })
                  }
                >
                  {isFollowing
                    ? t('posts.menu_unfollow')
                    : t('posts.menu_follow')}
                </DropdownMenu.Item>
              ) : null}
            </>
          ) : null}
          {canDelete && onDeletePost ? (
            <DropdownMenu.Item
              color="red"
              disabled={isBusy || isOptimistic}
              onSelect={() => openDialog('delete')}
            >
              {t('posts.menu_delete')}
            </DropdownMenu.Item>
          ) : null}
          {canWarn && isAuthorActive ? (
            <>
              <DropdownMenu.Separator />
              <DropdownMenu.Item
                disabled={isOptimistic}
                onSelect={() => openDialog('warn')}
              >
                {t('admin.warnings.post_warn')}
              </DropdownMenu.Item>
              {onDeletePost ? (
                <DropdownMenu.Item
                  color="red"
                  disabled={isOptimistic}
                  onSelect={() => openDialog('delete_warn')}
                >
                  {t('admin.warnings.post_delete_warn')}
                </DropdownMenu.Item>
              ) : null}
            </>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Root>

      <PostDeleteDialog
        title={t('posts.delete_confirm_title')}
        description={t('posts.delete_confirm_description')}
        open={dialog.open && dialog.kind === 'delete'}
        onOpenChange={setDialogOpen}
        onConfirm={handleDelete}
        triggerRef={triggerRef}
      />
      {canWarn ? (
        <AdminPostWarnDialog
          post={post}
          deletePost={dialog.kind === 'delete_warn'}
          open={dialog.open && dialog.kind !== 'delete'}
          onOpenChange={setDialogOpen}
          // Si se borró, el «…» ya no está: el foco pasa al contenido.
          restoreFocus={() =>
            (triggerRef.current ?? document.getElementById('main'))?.focus({
              preventScroll: true,
            })
          }
        />
      ) : null}
    </>
  );
}
