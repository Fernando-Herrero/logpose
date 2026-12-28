import { queryOptions } from '@tanstack/react-query';

import type { OrpcClient } from '@/integrations/orpc/orpc.client';

export const getCardsQueriesOptions = (client: OrpcClient) => ({
  list: () =>
    queryOptions({
      queryKey: ['cards'],
      queryFn: () => client.cards.list(),
      // El catálogo solo cambia al desplegar.
      staleTime: Infinity,
    }),
});
