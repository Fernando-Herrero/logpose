import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import type * as z from 'zod/v4';

type Bounty = z.infer<typeof cardSchema>['bounties'][number];

/** La más alta de las ya vistas, no la última: un flashback puede contar después una antigua. */
export function highestSeenBounty(
  bounties: Bounty[],
  lastWatchedEpisode: number,
) {
  return bounties
    .filter(({ episode }) => episode <= lastWatchedEpisode)
    .sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0))[0];
}
