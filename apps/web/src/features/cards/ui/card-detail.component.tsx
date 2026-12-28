import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { Box, Flex, Grid } from '@radix-ui/themes';
import classNames from 'classnames';
import { useTranslation } from 'next-i18next/pages';
import { useState } from 'react';
import type * as z from 'zod/v4';

import { useUnlockedCards } from '@/features/cards/api/use-cards';
import { CardArrow } from '@/features/cards/ui/card-arrow.component';
import { CardFlip } from '@/features/cards/ui/card-flip.component';
import { CardInfo } from '@/features/cards/ui/card-info.component';
import { CardMotionButton } from '@/features/cards/ui/card-motion-button.component';
import { CardReel } from '@/features/cards/ui/card-reel.component';
import { CardTextButton } from '@/features/cards/ui/card-text-button.component';

type Card = z.infer<typeof cardSchema>;

type CardDetailProps = {
  cards: Card[];
  initialCard: Card;
  lastWatchedEpisode: number;
};

/** Lo de dentro del modal. Se monta al abrirlo, así que siempre empieza en la carta pulsada. */
export function CardDetail({
  cards,
  initialCard,
  lastWatchedEpisode,
}: CardDetailProps) {
  const { t } = useTranslation();
  const [galleryCard, setGalleryCard] = useState(initialCard);
  const [reelCard, setReelCard] = useState<Card>();
  const [showInfo, setShowInfo] = useState(false);
  const card = reelCard ?? galleryCard;
  const unlocked = card.episode <= lastWatchedEpisode;
  const characterCards = useUnlockedCards(lastWatchedEpisode).filter(
    ({ characterSlug }) => characterSlug === card.characterSlug,
  );

  /** Sigue por la galería aunque se haya elegido otra en el carrete, que puede estar fuera de los filtros. */
  const index = cards.indexOf(galleryCard);
  const arrow = (direction: 'previous' | 'next') => {
    const target = cards[direction === 'previous' ? index - 1 : index + 1];
    return (
      <CardArrow
        direction={direction}
        disabled={!target}
        onClick={() => {
          if (!target) return;
          setGalleryCard(target);
          setReelCard(undefined);
        }}
      />
    );
  };

  return (
    // El hueco de la derecha deja sitio al botón de cerrar
    <Grid
      columns={{ initial: '1', sm: '2' }}
      gap={{ initial: '3', sm: '5' }}
      className="sm:pr-8"
    >
      {/* `contents`: desde `sm` cada botón es una celda, y sin botones no queda fila */}
      <Flex gap="4" className="sm:contents">
        <CardTextButton
          onClick={() => setShowInfo(!showInfo)}
          className="sm:hidden"
        >
          {t(
            showInfo
              ? 'dashboard.pages.cards.detail.view_card'
              : 'dashboard.pages.cards.detail.view_info',
          )}
        </CardTextButton>
        {unlocked && !showInfo && <CardMotionButton />}
      </Flex>
      {/* En móvil, carta y ficha comparten hueco, y la carta mide lo que deja libre el resto del modal (~295px) */}
      <Box
        className={classNames(
          'relative mx-auto w-full max-w-75 max-sm:col-start-1 max-sm:row-start-2 max-sm:max-w-[min(100%,calc((100dvh-295px)*5/7))]',
          showInfo && 'max-sm:invisible',
        )}
      >
        <CardFlip
          key={card.slug}
          card={card}
          unlocked={unlocked}
          lastWatchedEpisode={lastWatchedEpisode}
        />
        {arrow('previous')}
        {arrow('next')}
      </Box>
      <Box
        aria-live="polite"
        className={classNames(
          'bg-deep rounded-xl p-5 max-sm:col-start-1 max-sm:row-start-2',
          !showInfo && 'max-sm:invisible',
        )}
      >
        <CardInfo
          card={card}
          unlocked={unlocked}
          lastWatchedEpisode={lastWatchedEpisode}
        />
      </Box>
      {/* En una bloqueada diría de quién es la carta */}
      {unlocked && characterCards.length > 1 && (
        <CardReel
          // Al pasar de carta con las flechas, el carrete nace de nuevo y se centra
          key={galleryCard.slug}
          cards={characterCards}
          current={card}
          onSelect={setReelCard}
        />
      )}
    </Grid>
  );
}
