import { useSuspenseQueries } from '@tanstack/react-query';

import { useLocale } from '@/integrations/next-i18next/use-locale';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

export function useAdminCatalogArcs() {
  const [sagas, arcs] = useSuspenseQueries({
    queries: [
      allQueriesOptions.serie.sagas(),
      allQueriesOptions.serie.allArcs(),
    ],
  });

  return { ...sagas.data, arcs: arcs.data.arcs };
}

export function useAdminCatalogEpisodes(arcSlug: string) {
  const locale = useLocale();
  const [episodes, texts] = useSuspenseQueries({
    queries: [
      allQueriesOptions.serie.episodesByArc(arcSlug),
      allQueriesOptions.serie.arcTexts(arcSlug, locale),
    ],
  });

  return { episodes: episodes.data.episodes, texts: texts.data };
}
