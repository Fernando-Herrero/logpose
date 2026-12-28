import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { useTranslation } from 'next-i18next/pages';
import { useState } from 'react';
import type * as z from 'zod/v4';

import { highestSeenBounty } from '@/features/cards/cards.selectors';
import { CardFace } from '@/features/cards/ui/card-face.component';
import { CardPoster } from '@/features/cards/ui/card-poster.component';

type CardFlipProps = {
  card: z.infer<typeof cardSchema>;
  unlocked: boolean;
  lastWatchedEpisode: number;
};

/** La carta grande: al pulsarla se da la vuelta y enseña el cartel. Una bloqueada no gira: ya se ve por detrás. */
export function CardFlip({
  card,
  unlocked,
  lastWatchedEpisode,
}: CardFlipProps) {
  const { t } = useTranslation();
  const [flipped, setFlipped] = useState(false);
  const face = <CardFace card={card} unlocked={unlocked} large />;

  if (!unlocked) return face;

  return (
    <button
      type="button"
      onClick={() => setFlipped(!flipped)}
      className="focus-visible:outline-highlight block w-full cursor-pointer rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4"
    >
      <span className="sr-only">
        {t('dashboard.pages.cards.detail.flip')}:{' '}
      </span>
      <span data-flipped={flipped} className="card-flip">
        <span aria-hidden={flipped}>{face}</span>
        <span aria-hidden={!flipped}>
          <CardPoster
            card={card}
            bounty={highestSeenBounty(card.bounties, lastWatchedEpisode)}
          />
        </span>
      </span>
    </button>
  );
}
