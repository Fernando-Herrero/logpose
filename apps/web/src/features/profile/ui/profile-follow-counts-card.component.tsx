import type { userSummarySchema } from '@logpose/contracts/common/user.schemas';
import {
  Avatar,
  Box,
  Button,
  Card,
  Flex,
  Heading,
  Skeleton,
  Text,
} from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { Suspense, useState } from 'react';
import type * as z from 'zod/v4';

import { SuspendedBadge } from '@/components/suspended-badge/suspended-badge.component';
import { VerifiedBadge } from '@/components/verified-badge/verified-badge.component';
import { resolveAvatarSrc } from '@/features/avatar/avatar.constants';
import {
  useProfileFollowers,
  useProfileFollowing,
  useProfileStats,
} from '@/features/profile/api/use-profile';
import { getUserDisplayName } from '@/features/profile/profile.constants';

type UserSummary = z.infer<typeof userSummarySchema>;

type ProfileFollowCountsCardProps = {
  userId: string;
};

type FollowListKind = 'followers' | 'following';

function ProfileFollowUserRow({ user }: { user: UserSummary }) {
  const name = getUserDisplayName(user);
  const avatarSrc = resolveAvatarSrc(user.avatar);

  return (
    <Link
      href={`/dashboard/users/${user._id}`}
      className="tile clickable flex items-center gap-3"
    >
      <Avatar
        src={avatarSrc}
        alt=""
        fallback={name.slice(0, 1).toUpperCase()}
        size="2"
        radius="full"
        className="border-highlight/20 shrink-0 border"
      />
      <Flex direction="column" gap="0" className="min-w-0 flex-1">
        <Flex align="center" gap="1" className="min-w-0">
          <Text
            as="span"
            size="2"
            weight="medium"
            className="text-foreground truncate"
          >
            {name}
          </Text>
          <VerifiedBadge verified={user.verified} />
        </Flex>
        <Text as="span" size="1" color="gray" className="truncate">
          @{user.username}
        </Text>
      </Flex>
      <SuspendedBadge isActive={user.isActive} />
    </Link>
  );
}

function ProfileFollowersList({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const { data: users } = useProfileFollowers(userId);

  if (users.length === 0) {
    return (
      <Text as="p" size="2" className="text-foreground/50 py-2 italic">
        {t('profile.follow_list_empty_followers')}
      </Text>
    );
  }

  return (
    <Flex asChild direction="column" gap="2">
      <ul className="m-0 max-h-48 list-none overflow-y-auto p-0">
        {users.map(user => (
          <li key={user._id}>
            <ProfileFollowUserRow user={user} />
          </li>
        ))}
      </ul>
    </Flex>
  );
}

function ProfileFollowingList({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const { data: users } = useProfileFollowing(userId);

  if (users.length === 0) {
    return (
      <Text as="p" size="2" className="text-foreground/50 py-2 italic">
        {t('profile.follow_list_empty_following')}
      </Text>
    );
  }

  return (
    <Flex asChild direction="column" gap="2">
      <ul className="m-0 max-h-48 list-none overflow-y-auto p-0">
        {users.map(user => (
          <li key={user._id}>
            <ProfileFollowUserRow user={user} />
          </li>
        ))}
      </ul>
    </Flex>
  );
}

function ProfileFollowListSkeleton() {
  return (
    <Flex direction="column" gap="2">
      {Array.from({ length: 3 }, (_, index) => (
        <Flex key={index} align="center" gap="3" className="tile">
          <Skeleton height="32px" width="32px" className="rounded-full" />
          <Flex direction="column" gap="1" className="flex-1">
            <Skeleton height="14px" width="60%" />
            <Skeleton height="12px" width="40%" />
          </Flex>
        </Flex>
      ))}
    </Flex>
  );
}

export function ProfileFollowCountsCard({
  userId,
}: ProfileFollowCountsCardProps) {
  const { t } = useTranslation();
  const { data: stats } = useProfileStats(userId);
  const [expandedList, setExpandedList] = useState<FollowListKind | null>(null);

  const items: { kind: FollowListKind; label: string; value: number }[] = [
    {
      kind: 'followers',
      label: t('profile.followers'),
      value: stats.followersCount,
    },
    {
      kind: 'following',
      label: t('profile.following'),
      value: stats.followingCount,
    },
  ];

  return (
    <Card asChild className="card p-4">
      <section aria-labelledby="profile-follow-title">
        <Heading
          as="h2"
          id="profile-follow-title"
          size="3"
          mb="4"
          className="text-highlight"
        >
          {t('profile.follow_title')}
        </Heading>
        <Flex gap="3">
          {items.map(item => {
            const isActive = expandedList === item.kind;

            return (
              <Button
                key={item.kind}
                type="button"
                variant={isActive ? 'soft' : 'outline'}
                color="orange"
                highContrast={isActive}
                aria-expanded={isActive}
                aria-controls={`profile-follow-list-${item.kind}`}
                className="h-auto flex-1 flex-col items-center gap-1 p-3"
                onClick={() =>
                  setExpandedList(current =>
                    current === item.kind ? null : item.kind,
                  )
                }
              >
                <Text
                  as="span"
                  size="5"
                  weight="bold"
                  className="text-highlight"
                >
                  {item.value}
                </Text>
                <Text as="span" size="1" color="gray" align="center">
                  {item.label}
                </Text>
              </Button>
            );
          })}
        </Flex>

        {expandedList ? (
          <Box
            id={`profile-follow-list-${expandedList}`}
            className="border-highlight/10 mt-4 border-t pt-4 motion-safe:animate-[profile-fade-up_0.5s_ease-out_both]"
          >
            <Suspense fallback={<ProfileFollowListSkeleton />}>
              {expandedList === 'followers' ? (
                <ProfileFollowersList userId={userId} />
              ) : (
                <ProfileFollowingList userId={userId} />
              )}
            </Suspense>
          </Box>
        ) : null}
      </section>
    </Card>
  );
}

export function ProfileFollowCountsCardSkeleton() {
  const { t } = useTranslation();

  return (
    <Card className="card p-4">
      <Heading as="h2" size="3" mb="4" className="text-highlight">
        {t('profile.follow_title')}
      </Heading>
      <Flex gap="3">
        <Skeleton height="76px" className="flex-1" />
        <Skeleton height="76px" className="flex-1" />
      </Flex>
    </Card>
  );
}
