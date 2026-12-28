import { cardRaritySchema } from '@logpose/contracts/common/card.schemas';
import {
  Box,
  Flex,
  Grid,
  Heading,
  SegmentedControl,
  Select,
  Skeleton,
  Text,
} from '@radix-ui/themes';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { useAuthSession } from '@/features/auth/api/use-auth';
import { useUnlockedCards } from '@/features/cards/api/use-cards';
import { CardItem } from '@/features/cards/ui/card-item.component';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

const RARITIES = ['all', ...cardRaritySchema.options] as const;
const STATUSES = ['all', 'unlocked', 'locked'] as const;

function CardGrid({ lastWatchedEpisode }: { lastWatchedEpisode: number }) {
  const { t } = useTranslation();
  const router = useRouter();
  const {
    data: { cards },
  } = useSuspenseQuery(allQueriesOptions.cards.list());
  const unlockedCards = useUnlockedCards(lastWatchedEpisode);
  const rarity = RARITIES.find(value => value === router.query.rarity) ?? 'all';
  const status = STATUSES.find(value => value === router.query.status) ?? 'all';

  const visibleCards = cards.filter(card => {
    const cardStatus =
      card.episode <= lastWatchedEpisode ? 'unlocked' : 'locked';
    return (
      (rarity === 'all' || card.rarity === rarity) &&
      (status === 'all' || cardStatus === status)
    );
  });

  /** Con lo que vale por defecto fuera de la URL. */
  const setFilters = (rarity: string, status: string) =>
    void router.replace(
      {
        query: {
          ...(rarity !== 'all' && { rarity }),
          ...(status !== 'all' && { status }),
        },
      },
      undefined,
      { shallow: true },
    );

  return (
    <>
      <Text as="p" size="2" mb="4" className="text-foreground/75">
        {t('dashboard.pages.cards.count', {
          unlocked: unlockedCards.length,
          total: cards.length,
        })}
      </Text>
      <Flex gap="3" mb="6" wrap="wrap">
        <SegmentedControl.Root
          aria-label={t('dashboard.pages.cards.filters.status_label')}
          value={status}
          onValueChange={value => setFilters(rarity, value)}
          className="border-highlight/15 border"
        >
          {STATUSES.map(value => (
            <SegmentedControl.Item key={value} value={value}>
              {t(`dashboard.pages.cards.filters.status.${value}`)}
            </SegmentedControl.Item>
          ))}
        </SegmentedControl.Root>
        <Select.Root
          value={rarity}
          onValueChange={value => setFilters(value, status)}
        >
          <Select.Trigger
            aria-label={t('dashboard.pages.cards.filters.rarity_label')}
          />
          <Select.Content>
            {RARITIES.map(value => (
              <Select.Item key={value} value={value}>
                {value === 'all'
                  ? t('dashboard.pages.cards.filters.all_rarities')
                  : t(`dashboard.pages.cards.rarity.${value}`)}
              </Select.Item>
            ))}
          </Select.Content>
        </Select.Root>
      </Flex>
      {visibleCards.length === 0 ? (
        <Text as="p" size="2" className="text-foreground/75">
          {t('dashboard.pages.cards.filters.empty')}
        </Text>
      ) : (
        <Grid
          asChild
          gap="4"
          className="grid-cols-[repeat(auto-fill,minmax(150px,1fr))]"
        >
          <ul className="m-0 list-none p-0">
            {visibleCards.map(card => (
              <CardItem
                key={card.slug}
                cards={visibleCards}
                initialCard={card}
                lastWatchedEpisode={lastWatchedEpisode}
              />
            ))}
          </ul>
        </Grid>
      )}
    </>
  );
}

export default function CardsPageContent() {
  const { t } = useTranslation();
  const { user } = useAuthSession();

  return (
    <Box className="mx-auto max-w-6xl pb-24">
      <Heading
        as="h1"
        size="6"
        mb="2"
        className="font-one-piece text-highlight tracking-wide"
      >
        {t('dashboard.pages.cards.title')}
      </Heading>
      <ErrorBoundary FallbackComponent={QueryErrorFallback}>
        <Suspense fallback={<Skeleton height="60vh" />}>
          <CardGrid lastWatchedEpisode={user?.lastWatchedEpisode ?? 0} />
        </Suspense>
      </ErrorBoundary>
    </Box>
  );
}
