import { Avatar } from '@radix-ui/themes';
import Link from 'next/link';
import { useState } from 'react';

import {
  DEFAULT_AVATAR_SRC,
  resolveAvatarSrc,
} from '@/features/avatar/avatar.constants';
import type { PostPublic } from '@/features/posts/posts.types';
import { getUserDisplayName } from '@/features/profile/profile.constants';

export function PostAuthorAvatar({ author }: { author: PostPublic['userId'] }) {
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const authorName = getUserDisplayName(author);

  return (
    <Link href={`/dashboard/users/${author._id}`} className="shrink-0">
      <Avatar
        src={
          avatarLoadError ? DEFAULT_AVATAR_SRC : resolveAvatarSrc(author.avatar)
        }
        alt={authorName}
        fallback={authorName.slice(0, 1).toUpperCase()}
        size={{ initial: '2', sm: '4' }}
        radius="full"
        className="border-highlight/20 border"
        onLoadingStatusChange={status => {
          if (status === 'error') {
            setAvatarLoadError(true);
          }
        }}
      />
    </Link>
  );
}
