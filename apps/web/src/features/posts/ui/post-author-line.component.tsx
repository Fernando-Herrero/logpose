import { Flex, Text } from '@radix-ui/themes';
import Link from 'next/link';
import type { PropsWithChildren } from 'react';

import { RelativeTime } from '@/components/relative-time/relative-time.component';
import { SuspendedBadge } from '@/components/suspended-badge/suspended-badge.component';
import { VerifiedBadge } from '@/components/verified-badge/verified-badge.component';
import type { PostPublic } from '@/features/posts/posts.types';
import { getUserDisplayName } from '@/features/profile/profile.constants';

type PostAuthorLineProps = PropsWithChildren<{
  author: PostPublic['userId'];
  createdAt?: string;
}>;

/** Quién lo ha escrito y hace cuánto. */
export function PostAuthorLine({
  author,
  createdAt,
  children,
}: PostAuthorLineProps) {
  return (
    <Flex
      align="center"
      gap="1"
      wrap="wrap"
      className="text-foreground/55 min-w-0 flex-1"
    >
      <Link
        href={`/dashboard/users/${author._id}`}
        className="text-highlight flex max-w-[45%] items-center gap-1 truncate underline-offset-2 hover:underline"
      >
        <Text as="span" size="2" weight="medium" className="truncate">
          {getUserDisplayName(author)}
        </Text>
        <VerifiedBadge verified={author.verified} />
      </Link>
      <Text as="span" size="1" color="gray">
        ·
      </Text>
      <Text as="span" size="1" color="gray" className="truncate">
        @{author.username}
      </Text>
      <SuspendedBadge isActive={author.isActive} />
      {createdAt ? (
        <>
          <Text as="span" size="1" color="gray">
            ·
          </Text>
          <RelativeTime iso={createdAt} />
        </>
      ) : null}
      {children}
    </Flex>
  );
}
