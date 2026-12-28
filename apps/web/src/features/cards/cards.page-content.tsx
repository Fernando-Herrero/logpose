import { Box, Grid, Heading, Skeleton, Text } from '@radix-ui/themes';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { useAuthSession } from '@/features/auth/api/use-auth';
import { useUnlockedCards } from '@/features/cards/api/use-cards';
import { CardItem } from '@/features/cards/ui/card-item.component';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

function CardGrid({ lastWatchedEpisode }: { lastWatchedEpisode: number }) {
  const { t } = useTranslation();
  const {
    data: { cards },
  } = useSuspenseQuery(allQueriesOptions.cards.list());
  const unlockedCards = useUnlockedCards(lastWatchedEpisode);

  return (
    <>
      <Text as="p" size="2" mb="6" className="text-foreground/75">
        {t('dashboard.pages.cards.count', {
          unlocked: unlockedCards.length,
          total: cards.length,
        })}
      </Text>
      <Grid
        asChild
        gap="4"
        className="grid-cols-[repeat(auto-fill,minmax(150px,1fr))]"
      >
        <ul className="m-0 list-none p-0">
          {cards.map(card => (
            <CardItem
              key={card.slug}
              card={card}
              unlocked={card.episode <= lastWatchedEpisode}
            />
          ))}
        </ul>
      </Grid>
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
