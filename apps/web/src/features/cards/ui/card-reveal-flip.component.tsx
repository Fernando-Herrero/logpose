import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { Box, Text } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

import { CardBack } from '@/features/cards/ui/card-back.component';
import { CardFace } from '@/features/cards/ui/card-face.component';

type CardRevealFlipProps = {
  card: z.infer<typeof cardSchema>;
  flipped: boolean;
  onFlip: () => void;
};

/** Una carta nueva: boca abajo hasta que se toca. */
export function CardRevealFlip({ card, flipped, onFlip }: CardRevealFlipProps) {
  const { t } = useTranslation();

  return (
    <Box aria-live="polite" className="mx-auto max-w-65">
      {/* Fuera del tabulador: con el teclado ya la gira el botón de abajo, que tiene el foco */}
      <button
        type="button"
        tabIndex={-1}
        onClick={onFlip}
        data-burst={flipped ? card.rarity : undefined}
        className="card-burst block w-full cursor-pointer text-left"
      >
        <span data-flipped={flipped} className="card-flip">
          <span aria-hidden={flipped}>
            <CardBack>
              <Text size="4" className="text-highlight">
                {t('dashboard.pages.cards.episode', {
                  number: card.episode,
                })}
              </Text>
            </CardBack>
          </span>
          <span aria-hidden={!flipped}>
            <CardFace card={card} unlocked large />
          </span>
        </span>
      </button>
    </Box>
  );
}
