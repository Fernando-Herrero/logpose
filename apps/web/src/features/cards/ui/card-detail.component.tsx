import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import {
  Box,
  DataList,
  Dialog,
  Flex,
  Grid,
  IconButton,
} from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { useState } from 'react';
import type * as z from 'zod/v4';

import { Icon } from '@/components/icons/icon';
import { CardFace } from '@/features/cards/ui/card-face.component';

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
  const { t } = useTranslation(['common', 'cards']);
  const [card, setCard] = useState(initialCard);
  const unlocked = card.episode <= lastWatchedEpisode;

  /** Da la vuelta en los extremos: un botón desactivado perdería el foco del teclado. */
  const move = (step: number) =>
    setCard(cards.at((cards.indexOf(card) + step) % cards.length) ?? card);

  return (
    // El hueco de la derecha y, en móvil, la carta más estrecha dejan sitio al botón de cerrar
    <Grid columns={{ initial: '1', sm: '2' }} gap="5" className="sm:pr-8">
      <Box className="mx-auto w-full max-w-60 sm:max-w-75">
        <CardFace key={card.slug} card={card} unlocked={unlocked} large />
      </Box>
      {cards.length > 1 && (
        <Flex justify="center" gap="5" className="sm:order-last sm:col-span-2">
          <IconButton
            variant="outline"
            color="gray"
            size="3"
            aria-label={t('dashboard.pages.cards.detail.previous')}
            onClick={() => move(-1)}
          >
            <Icon.CaretLeft size={18} />
          </IconButton>
          <IconButton
            variant="outline"
            color="gray"
            size="3"
            aria-label={t('dashboard.pages.cards.detail.next')}
            onClick={() => move(1)}
          >
            <Icon.CaretRight size={18} />
          </IconButton>
        </Flex>
      )}
      <Box aria-live="polite" className="bg-deep rounded-xl p-5">
        <DataList.Root orientation="vertical" size="3">
          <DataList.Item>
            <DataList.Label>
              {t('dashboard.pages.cards.detail.name')}
            </DataList.Label>
            <DataList.Value>
              <Dialog.Title size="6" mb="0" className="text-highlight">
                {unlocked
                  ? t(`${card.slug}.name`, {
                      ns: 'cards',
                      defaultValue: card.slug,
                    })
                  : '???'}
              </Dialog.Title>
            </DataList.Value>
          </DataList.Item>
          <DataList.Item>
            <DataList.Label>
              {t('dashboard.pages.cards.detail.description')}
            </DataList.Label>
            <DataList.Value>
              <Dialog.Description size="3">
                {unlocked
                  ? t(`${card.slug}.description`, {
                      ns: 'cards',
                      defaultValue: '',
                    })
                  : t('dashboard.pages.cards.detail.missing', {
                      count: card.episode - lastWatchedEpisode,
                    })}
              </Dialog.Description>
            </DataList.Value>
          </DataList.Item>
          <DataList.Item>
            <DataList.Label>
              {t('dashboard.pages.cards.detail.episode')}
            </DataList.Label>
            <DataList.Value>{card.episode}</DataList.Value>
          </DataList.Item>
          <DataList.Item>
            <DataList.Label>
              {t('dashboard.pages.cards.detail.rarity')}
            </DataList.Label>
            <DataList.Value>
              {unlocked
                ? t(`dashboard.pages.cards.rarity.${card.rarity}`)
                : '???'}
            </DataList.Value>
          </DataList.Item>
        </DataList.Root>
      </Box>
    </Grid>
  );
}
