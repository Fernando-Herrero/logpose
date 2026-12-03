import { DotsThreeIcon } from '@phosphor-icons/react';
import {
  AlertDialog,
  Button,
  DropdownMenu,
  Flex,
  IconButton,
} from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { useRef, useState } from 'react';

import { useAuthSession } from '@/features/auth/api/use-auth';
import type { PostPublic } from '@/features/posts/posts.types';
import { useSetFollowingMutation } from '@/features/profile/api/use-profile';

type PostCardMenuProps = {
  post: PostPublic;
  onDeletePost?: (postId: string) => void;
};

export function PostCardMenu({ post, onDeletePost }: PostCardMenuProps) {
  const { t } = useTranslation();
  const { user, isAdmin } = useAuthSession();
  const setFollowing = useSetFollowingMutation();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const isConfirmedRef = useRef(false);

  if (!user) {
    return null;
  }

  const contentAuthorId =
    post.isRetweet && post.originalAuthor
      ? post.originalAuthor._id
      : post.userId._id;
  const isContentAuthor = user._id === contentAuthorId;
  const isFollowing = user.following.includes(contentAuthorId);
  // En un retweet se borra el original, que se lleva sus retweets (como Twitter).
  const canDelete = isContentAuthor || isAdmin;
  const showAuthorActions = !isContentAuthor;
  const isBusy = setFollowing.isPending;

  if (!showAuthorActions && !(canDelete && onDeletePost)) {
    return null;
  }

  function handleDelete() {
    if (post._id.startsWith('optimistic-') || !onDeletePost) {
      return;
    }

    isConfirmedRef.current = true;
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
            </>
          ) : null}
          {canDelete && onDeletePost ? (
            <DropdownMenu.Item
              color="red"
              disabled={isBusy || post._id.startsWith('optimistic-')}
              onSelect={() => setConfirmOpen(true)}
            >
              {t('posts.menu_delete')}
            </DropdownMenu.Item>
          ) : null}
        </DropdownMenu.Content>
      </DropdownMenu.Root>

      <AlertDialog.Root open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialog.Content
          maxWidth="450px"
          onCloseAutoFocus={event => {
            event.preventDefault();
            // Al borrar, el botón «…» desaparece con el post: el foco pasa al contenido.
            const target = isConfirmedRef.current
              ? document.getElementById('main')
              : triggerRef.current;
            target?.focus({ preventScroll: true });
          }}
        >
          <AlertDialog.Title>
            {t('posts.delete_confirm_title')}
          </AlertDialog.Title>
          <AlertDialog.Description size="2">
            {t('posts.delete_confirm_description')}
          </AlertDialog.Description>
          <Flex gap="3" mt="4" justify="end">
            <AlertDialog.Cancel>
              <Button variant="outline" color="gray">
                {t('posts.delete_confirm_cancel')}
              </Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button color="red" onClick={handleDelete}>
                {t('posts.delete_confirm_action')}
              </Button>
            </AlertDialog.Action>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </>
  );
}
