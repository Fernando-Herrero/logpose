import {
  Box,
  Card,
  Flex,
  Grid,
  Heading,
  Skeleton,
  Text,
} from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { useAuthSession } from '@/features/auth/api/use-auth';
import { useProfileUser } from '@/features/profile/api/use-profile';
import type { ProfileUser } from '@/features/profile/profile.types';
import { ProfileCollectionTeaser } from '@/features/profile/ui/profile-collection-teaser.component';
import {
  ProfileFollowCountsCard,
  ProfileFollowCountsCardSkeleton,
} from '@/features/profile/ui/profile-follow-counts-card.component';
import { ProfileIdentityCard } from '@/features/profile/ui/profile-identity-card.component';
import { ProfilePostsTabs } from '@/features/profile/ui/profile-posts-tabs.component';
import { ProfileProgressCard } from '@/features/profile/ui/profile-progress-card.component';
import {
  ProfileRankingSidebar,
  ProfileRankingSidebarSkeleton,
} from '@/features/profile/ui/profile-ranking-sidebar.component';
import {
  ProfileStatsCard,
  ProfileStatsCardSkeleton,
} from '@/features/profile/ui/profile-stats-card.component';

type ProfilePageContentProps = {
  userId?: string;
};

type ProfilePageBodyProps = {
  user: ProfileUser;
  isOwner: boolean;
  isFollowing: boolean;
};

function ProfilePageTitle({ children }: { children: string }) {
  return (
    <Heading
      as="h1"
      size="6"
      mb="2"
      className="font-one-piece text-highlight tracking-wide"
    >
      {children}
    </Heading>
  );
}

/** Lo único que ven los demás de una cuenta suspendida, como en X. */
function ProfileSuspended({ username }: { username: string }) {
  const { t } = useTranslation();

  return (
    <Box className="mx-auto max-w-6xl">
      <ProfilePageTitle>
        {t('profile.user_profile_title', { username })}
      </ProfilePageTitle>
      <Card asChild className="card mt-6 p-4">
        <section aria-labelledby="profile-suspended-title">
          <Heading
            as="h2"
            id="profile-suspended-title"
            size="3"
            mb="2"
            className="text-highlight"
          >
            {t('profile.suspended_title')}
          </Heading>
          <Text as="p" size="2" color="gray">
            {t('profile.suspended_description')}
          </Text>
        </section>
      </Card>
    </Box>
  );
}

function ProfilePageBody({ user, isOwner, isFollowing }: ProfilePageBodyProps) {
  const { t } = useTranslation();
  const showRanking = isOwner;

  return (
    <Box className="mx-auto max-w-6xl">
      <ProfilePageTitle>
        {isOwner
          ? t('profile.title')
          : t('profile.user_profile_title', { username: user.username })}
      </ProfilePageTitle>
      <Text as="p" size="2" color="gray" mb="6" className="text-foreground/75">
        {isOwner ? t('profile.subtitle') : t('profile.user_profile_subtitle')}
      </Text>

      <Grid
        columns={{ initial: '1', md: showRanking ? '3' : '1' }}
        gap="6"
        className="motion-safe:animate-[profile-fade-up_0.5s_ease-out_both]"
      >
        <Flex
          direction="column"
          gap="6"
          className={showRanking ? 'md:col-span-2' : undefined}
        >
          <Grid
            columns={{ initial: '1', lg: '2' }}
            gap="6"
            className="items-start lg:grid-cols-[1.15fr_0.85fr]"
          >
            <ProfileIdentityCard
              user={user}
              isOwner={isOwner}
              isFollowing={isFollowing}
            />
            <Grid
              columns={{ initial: '1', sm: '2', lg: '1' }}
              gap="6"
              className="items-start"
            >
              <ErrorBoundary FallbackComponent={QueryErrorFallback}>
                <Suspense fallback={<ProfileFollowCountsCardSkeleton />}>
                  <ProfileFollowCountsCard userId={user._id} />
                </Suspense>
              </ErrorBoundary>
              <ErrorBoundary FallbackComponent={QueryErrorFallback}>
                <Suspense fallback={<Skeleton height="94px" />}>
                  <ProfileCollectionTeaser
                    lastWatchedEpisode={user.lastWatchedEpisode}
                    isOwner={isOwner}
                  />
                </Suspense>
              </ErrorBoundary>
            </Grid>
          </Grid>

          <ProfileProgressCard user={user} isOwner={isOwner} />

          <ErrorBoundary FallbackComponent={QueryErrorFallback}>
            <Suspense fallback={<ProfileStatsCardSkeleton />}>
              <ProfileStatsCard userId={user._id} />
            </Suspense>
          </ErrorBoundary>

          <ErrorBoundary FallbackComponent={QueryErrorFallback}>
            <ProfilePostsTabs
              userId={user._id}
              privacy={user.privacy}
              isOwner={isOwner}
            />
          </ErrorBoundary>
        </Flex>

        {showRanking ? (
          <aside aria-labelledby="profile-ranking-title">
            <Flex direction="column" gap="6">
              <ErrorBoundary FallbackComponent={QueryErrorFallback}>
                <Suspense fallback={<ProfileRankingSidebarSkeleton />}>
                  <ProfileRankingSidebar currentUserId={user._id} />
                </Suspense>
              </ErrorBoundary>
            </Flex>
          </aside>
        ) : null}
      </Grid>
    </Box>
  );
}

function ProfilePageContentRemote({ userId }: { userId: string }) {
  const { user: sessionUser } = useAuthSession();
  const { data: profileUser } = useProfileUser(userId);

  if (profileUser.access === 'suspended') {
    return <ProfileSuspended username={profileUser.username} />;
  }

  const isOwner = sessionUser?._id === profileUser._id;
  const isFollowing =
    !isOwner && sessionUser
      ? sessionUser.following.includes(profileUser._id)
      : false;

  return (
    <ProfilePageBody
      user={profileUser}
      isOwner={isOwner}
      isFollowing={isFollowing}
    />
  );
}

function ProfilePageContentSkeleton() {
  return (
    <Box className="mx-auto max-w-6xl">
      <Skeleton height="32px" width="240px" mb="2" />
      <Skeleton height="16px" width="320px" mb="6" />
      <Skeleton height="320px" />
    </Box>
  );
}

export default function ProfilePageContent({
  userId,
}: ProfilePageContentProps) {
  const { user: sessionUser } = useAuthSession();

  if (userId) {
    return (
      <ErrorBoundary FallbackComponent={QueryErrorFallback}>
        <Suspense fallback={<ProfilePageContentSkeleton />}>
          <ProfilePageContentRemote userId={userId} />
        </Suspense>
      </ErrorBoundary>
    );
  }

  if (!sessionUser) {
    return null;
  }

  return (
    <ProfilePageBody
      user={{ access: 'full', ...sessionUser }}
      isOwner
      isFollowing={false}
    />
  );
}
