import {
  cardRaritySchema,
  type cardSchema,
} from '@logpose/contracts/common/card.schemas';
import type * as z from 'zod/v4';

type Card = z.infer<typeof cardSchema>;
type Bounty = Card['bounties'][number];

/** La más alta de las ya vistas, no la última: un flashback puede contar después una antigua. */
export function highestSeenBounty(
  bounties: Bounty[],
  lastWatchedEpisode: number,
) {
  return bounties
    .filter(({ episode }) => episode <= lastWatchedEpisode)
    .sort((a, b) => (b.amount ?? 0) - (a.amount ?? 0))[0];
}

const MAX_REVEALED = 5;

/** Lo que se gana al pasar de un episodio a otro: las más raras, con la mejor al final, y el resto, con la mejor delante. */
export function getCardsToReveal(cards: Card[], from: number, to: number) {
  const rank = ({ rarity }: Card) => cardRaritySchema.options.indexOf(rarity);
  const gained = cards
    .filter(({ episode }) => episode > from && episode <= to)
    .toSorted((a, b) => rank(a) - rank(b) || a.episode - b.episode);
  return {
    featured: gained.slice(-MAX_REVEALED),
    rest: gained.slice(0, -MAX_REVEALED).toReversed(),
  };
}
