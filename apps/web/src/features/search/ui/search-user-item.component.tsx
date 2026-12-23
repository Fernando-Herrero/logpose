import type { userSummarySchema } from '@logpose/contracts/common/user.schemas';
import type { userRankingEntrySchema } from '@logpose/contracts/features/users/schemas';
import { Avatar, Flex, Text } from '@radix-ui/themes';
import Link from 'next/link';
import type * as z from 'zod/v4';

import { SuspendedBadge } from '@/components/suspended-badge/suspended-badge.component';
import { VerifiedBadge } from '@/components/verified-badge/verified-badge.component';
import { resolveAvatarSrc } from '@/features/avatar/avatar.constants';
import { getUserDisplayName } from '@/features/profile/profile.constants';

type SearchUserItemProps = {
  /** Las sugerencias salen del ranking, que no trae bio ni cuentas suspendidas. */
  user: Omit<z.infer<typeof userRankingEntrySchema>, 'experience'> &
    Partial<Pick<z.infer<typeof userSummarySchema>, 'bio' | 'isActive'>>;
};

export function SearchUserItem({ user }: SearchUserItemProps) {
  const name = getUserDisplayName(user);

  return (
    <li>
      <Link
        href={`/dashboard/users/${user._id}`}
        className="tile clickable flex items-center gap-3"
      >
        <Avatar
          src={resolveAvatarSrc(user.avatar)}
          alt=""
          fallback={name.slice(0, 1).toUpperCase()}
          size="4"
          radius="full"
          className="border-highlight/20 shrink-0 border"
        />
        <Flex direction="column" className="min-w-0 flex-1">
          <Flex align="center" gap="1">
            <Text
              as="span"
              size="2"
              weight="medium"
              truncate
              className="text-highlight"
            >
              {name}
            </Text>
            <VerifiedBadge verified={user.verified} />
            <SuspendedBadge isActive={user.isActive ?? true} />
          </Flex>
          <Text as="span" size="1" color="gray" truncate>
            @{user.username}
          </Text>
          {user.bio ? (
            <Text
              as="span"
              size="2"
              className="text-foreground/75 line-clamp-2 wrap-anywhere"
            >
              {user.bio}
            </Text>
          ) : null}
        </Flex>
      </Link>
    </li>
  );
}
