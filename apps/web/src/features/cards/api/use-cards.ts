import { useSuspenseQuery } from '@tanstack/react-query';

import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useUnlockedCards(lastWatchedEpisode: number) {
  const { data } = useSuspenseQuery({
    ...allQueriesOptions.cards.list(),
    select: ({ cards }) =>
      cards.filter(card => card.episode <= lastWatchedEpisode),
  });
  return data;
}
