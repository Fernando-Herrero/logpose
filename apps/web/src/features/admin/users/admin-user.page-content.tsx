import { levelFromExperience } from '@logpose/contracts/common/level';
import {
  Avatar,
  Box,
  Card,
  Flex,
  Heading,
  Skeleton,
  Text,
} from '@radix-ui/themes';
import { usePrefetchQuery } from '@tanstack/react-query';
import Link from 'next/link';
import Router, { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { type PropsWithChildren, Suspense, useId } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { DangerZone } from '@/components/danger-zone/danger-zone.component';
import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { Icon } from '@/components/icons/icon';
import { AdminUserWarnings } from '@/features/admin/moderation/ui/admin-user-warnings.component';
import { AdminDeleteUser } from '@/features/admin/users/ui/admin-delete-user.component';
import { AdminUserStatus } from '@/features/admin/users/ui/admin-user-status.component';
import { resolveAvatarSrc } from '@/features/avatar/avatar.constants';
import {
  useProfileStats,
  useProfileUser,
} from '@/features/profile/api/use-profile';
import { getUserDisplayName } from '@/features/profile/profile.constants';
import { ProfileReadonlyRow } from '@/features/profile/ui/profile-readonly-row.component';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

function AdminUserSection({
  title,
  children,
}: PropsWithChildren<{ title: string }>) {
  const titleId = useId();

  return (
    <Card asChild className="card p-4">
      <section aria-labelledby={titleId}>
        <Heading
          as="h2"
          id={titleId}
          size="3"
          mb="3"
          className="text-highlight"
        >
          {title}
        </Heading>
        <Flex asChild direction="column" gap="3">
          <dl className="m-0">{children}</dl>
        </Flex>
      </section>
    </Card>
  );
}

type AdminUserDetailProps = { userId: string; onDeleted: () => unknown };

function AdminUserDetail({ userId, onDeleted }: AdminUserDetailProps) {
  const { t } = useTranslation();
  // Sin esto, la actividad y los avisos no se pedirían hasta que llegara el usuario.
  usePrefetchQuery(allQueriesOptions.profile.stats(userId));
  usePrefetchQuery(allQueriesOptions.admin.moderation(userId));
  const { data: user } = useProfileUser(userId);
  const { data: stats } = useProfileStats(userId);

  if (user.access !== 'full') {
    return null;
  }

  const name = getUserDisplayName(user);

  return (
    <Flex direction="column" gap="4">
      <Flex asChild align="center" gap="4">
        <header>
          <Avatar
            src={resolveAvatarSrc(user.avatar)}
            alt=""
            fallback={name.slice(0, 1).toUpperCase()}
            size="5"
            radius="full"
            className="border-highlight/20 shrink-0 border"
          />
          <Flex direction="column" gap="1" className="min-w-0">
            <Heading as="h1" size="5" className="text-highlight" truncate>
              {name}
            </Heading>
            <Text as="span" size="2" color="gray" truncate>
              @{user.username}
            </Text>
            <Flex align="center" gap="2" wrap="wrap">
              <AdminUserStatus user={user} />
            </Flex>
            <Link
              href={`/dashboard/users/${user._id}`}
              className="text-highlight/80 hover:text-highlight w-fit text-sm underline-offset-2 hover:underline"
            >
              {t('admin.users.view_profile')}
            </Link>
          </Flex>
        </header>
      </Flex>

      <AdminUserSection title={t('admin.users.private_title')}>
        <ProfileReadonlyRow
          label={t('profile.email_label')}
          value={user.email}
        />
        <ProfileReadonlyRow
          label={t('profile.phone_label')}
          value={user.phoneNumber ?? ''}
        />
        <ProfileReadonlyRow
          label={t('profile.address_label')}
          value={user.address ?? ''}
        />
      </AdminUserSection>

      <AdminUserSection title={t('admin.users.progress_title')}>
        <ProfileReadonlyRow
          label={t('admin.users.level')}
          value={String(levelFromExperience(user.experience))}
        />
        <ProfileReadonlyRow
          label={t('profile.progress_episode_label')}
          value={String(user.lastWatchedEpisode)}
        />
      </AdminUserSection>

      <AdminUserSection title={t('admin.users.activity_title')}>
        <ProfileReadonlyRow
          label={t('profile.stats_posts')}
          value={String(stats.myPosts ?? 0)}
        />
        <ProfileReadonlyRow
          label={t('profile.total_comments')}
          value={String(stats.totalComments ?? 0)}
        />
      </AdminUserSection>

      {/* Al admin no se le avisa. */}
      {user.role === 'admin' ? null : (
        <AdminUserWarnings userId={userId} username={user.username} />
      )}

      {user.role === 'admin' ? null : (
        <DangerZone description={t('admin.users.delete_description')}>
          <AdminDeleteUser user={user} onDeleted={onDeleted}>
            {t('settings.danger_zone.delete_button')}
          </AdminDeleteUser>
        </DangerZone>
      )}
    </Flex>
  );
}

export default function AdminUserPageContent({ userId }: { userId: string }) {
  const { t } = useTranslation();
  const { q } = useRouter().query;
  const listHref = { pathname: '/dashboard/admin', query: q ? { q } : {} };

  async function goToList() {
    // `Router` dice dónde está ahora: si ya se fue a otra página, no se le mueve.
    if (Router.query.id === userId) {
      await Router.replace(listHref);
    }
  }

  return (
    <Box className="mx-auto max-w-3xl">
      <Link
        href={listHref}
        className="text-highlight/80 hover:text-highlight mb-4 inline-flex items-center gap-1 text-sm underline-offset-2 hover:underline"
      >
        <Icon.CaretLeft />
        {t('admin.users.back')}
      </Link>
      <ErrorBoundary key={userId} FallbackComponent={QueryErrorFallback}>
        <Suspense fallback={<Skeleton height="320px" />}>
          <AdminUserDetail userId={userId} onDeleted={goToList} />
        </Suspense>
      </ErrorBoundary>
    </Box>
  );
}
