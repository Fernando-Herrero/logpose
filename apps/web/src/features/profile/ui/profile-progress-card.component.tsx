import { levelFromExperience } from '@logpose/contracts/common/level';
import {
  Card,
  Flex,
  Grid,
  Heading,
  Progress,
  Skeleton,
  Text,
} from '@radix-ui/themes';
import { usePrefetchQuery, useSuspenseQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { getPirateRank } from '@/features/profile/profile.constants';
import type { ProfileUser } from '@/features/profile/profile.types';
import {
  useSerieTotalEpisodes,
  useSerieTotalExperience,
} from '@/features/serie/api/use-serie';
import {
  getSerieXpPercent,
  getWatchedHours,
} from '@/features/serie/serie.selectors';
import { useLocale } from '@/integrations/next-i18next/use-locale';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

type ProfileProgressCardProps = {
  user: ProfileUser;
  isOwner?: boolean;
};

function ProfileSerieStats({
  lastWatchedEpisode,
}: {
  lastWatchedEpisode: number;
}) {
  const { t } = useTranslation();
  const locale = useLocale();
  // Cada hook de suspense para el componente hasta tener su dato: sin esto, el
  // episodio no se pediría hasta que llegaran las sagas, aunque no dependa de ellas.
  usePrefetchQuery(allQueriesOptions.serie.episode(lastWatchedEpisode));
  const totalEpisodes = useSerieTotalEpisodes();
  const { data: episode } = useSuspenseQuery(
    allQueriesOptions.serie.episode(lastWatchedEpisode),
  );
  const { data: arc } = useSuspenseQuery(
    allQueriesOptions.serie.arcTexts(episode.arcSlug, locale),
  );

  const items = [
    {
      label: t('profile.progress_episode_label'),
      value: t('serie.episode_number', { number: lastWatchedEpisode }),
    },
    {
      label: t('profile.progress_hours_label'),
      value: t('profile.progress_hours', {
        value: getWatchedHours(lastWatchedEpisode),
      }),
    },
    {
      label: t('profile.progress_share_label'),
      value: t('profile.progress_share', {
        // Hasta el 5 redondea a 0, y aquí siempre hay algún episodio visto.
        value: Math.round((lastWatchedEpisode / totalEpisodes) * 100) || '< 1',
      }),
    },
    {
      label: t('profile.progress_arc_label'),
      value: arc.name,
    },
  ];

  return (
    <Grid asChild columns={{ initial: '2', sm: '4' }} gap="3">
      <dl className="m-0">
        {items.map(item => (
          <Flex asChild key={item.label} direction="column" gap="1">
            <div className="tile">
              <Text asChild size="1" color="gray">
                <dt>{item.label}</dt>
              </Text>
              <Text
                asChild
                size="2"
                weight="medium"
                className="text-foreground"
              >
                <dd className="m-0">{item.value}</dd>
              </Text>
            </div>
          </Flex>
        ))}
      </dl>
    </Grid>
  );
}

function ProfileXpProgress({ experience }: { experience: number }) {
  const { t } = useTranslation();
  const totalExperience = useSerieTotalExperience();
  const level = levelFromExperience(experience);

  return (
    <Flex direction="column" gap="2">
      <Flex align="center" justify="between" gap="3">
        <Text as="span" size="2" className="text-foreground/85">
          {t('profile.progress_level_rank', {
            level,
            rank: t(`profile.rank.${getPirateRank(level)}`),
          })}
        </Text>
        <Text as="span" size="2" weight="bold" className="text-highlight">
          {t('profile.experience', { value: experience })}
        </Text>
      </Flex>
      <Progress
        aria-label={t('profile.progress_xp_label')}
        value={getSerieXpPercent(experience, totalExperience)}
        size="2"
        className="profile-xp-progress"
      />
      <Text as="p" size="1" color="gray" align="right">
        {t('profile.progress_xp_of_total', {
          current: experience,
          total: totalExperience,
        })}
      </Text>
    </Flex>
  );
}

export function ProfileProgressCard({
  user,
  isOwner = true,
}: ProfileProgressCardProps) {
  const { t } = useTranslation();

  return (
    <Card asChild className="card p-4">
      <section aria-labelledby="profile-progress-title">
        <Flex align="center" justify="between" gap="3" mb="4">
          <Heading
            as="h2"
            id="profile-progress-title"
            size="3"
            className="text-highlight"
          >
            {t('profile.progress_card_title')}
          </Heading>
          {isOwner ? (
            <Link
              href="/dashboard/serie"
              className="text-highlight/80 hover:text-highlight text-xs underline-offset-2 transition hover:underline"
            >
              {t('profile.progress_view_serie')}
            </Link>
          ) : null}
        </Flex>

        {user.lastWatchedEpisode > 0 ? (
          <ErrorBoundary FallbackComponent={QueryErrorFallback}>
            <Suspense fallback={<Skeleton height="160px" />}>
              <Flex direction="column" gap="3">
                <ProfileSerieStats
                  lastWatchedEpisode={user.lastWatchedEpisode}
                />
                <ProfileXpProgress experience={user.experience} />
              </Flex>
            </Suspense>
          </ErrorBoundary>
        ) : (
          <Text as="p" size="2" className="text-foreground/50 italic">
            {t(
              isOwner
                ? 'profile.progress_empty'
                : 'profile.progress_empty_other',
            )}
          </Text>
        )}
      </section>
    </Card>
  );
}
