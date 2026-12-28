import { Box, Button, Dialog, Flex } from '@radix-ui/themes';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'next-i18next/pages';
import { useState } from 'react';

import { getCardsToReveal } from '@/features/cards/cards.selectors';
import { CardFace } from '@/features/cards/ui/card-face.component';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

/** Se abre solo cuando el episodio avanza y trae cartas. Al entrar en la página no revela nada. */
export function CardReveal({
  lastWatchedEpisode,
}: {
  lastWatchedEpisode: number;
}) {
  const { t } = useTranslation();
  const [revealedUpTo, setRevealedUpTo] = useState(lastWatchedEpisode);
  const [index, setIndex] = useState(0);
  const { data } = useQuery({
    ...allQueriesOptions.cards.list(),
    enabled: lastWatchedEpisode > revealedUpTo,
  });

  // Al volver atrás, esas cartas se vuelven a bloquear y se revelarán otra vez
  if (lastWatchedEpisode < revealedUpTo) setRevealedUpTo(lastWatchedEpisode);

  const cards = getCardsToReveal(
    data?.cards ?? [],
    revealedUpTo,
    lastWatchedEpisode,
  );
  const card = cards[index];
  if (!card) return null;

  const isLast = index === cards.length - 1;
  const close = () => {
    setRevealedUpTo(lastWatchedEpisode);
    setIndex(0);
  };

  return (
    <Dialog.Root open onOpenChange={close}>
      <Dialog.Content
        maxWidth="360px"
        aria-describedby={undefined}
        className="border-highlight/20 bg-page border"
        // Sin botón que lo abriera, el foco vuelve al contenido de la página
        onCloseAutoFocus={event => {
          event.preventDefault();
          document.getElementById('main')?.focus({ preventScroll: true });
        }}
      >
        <Dialog.Title align="center" className="text-highlight">
          {t('dashboard.pages.cards.reveal.title', {
            count: cards.length,
            current: index + 1,
          })}
        </Dialog.Title>
        <Box aria-live="polite" className="mx-auto max-w-65">
          <CardFace key={card.slug} card={card} unlocked large />
        </Box>
        <Flex justify="center" gap="3" mt="5">
          {/* El primero, porque Radix le da el foco al abrir */}
          <Button onClick={isLast ? close : () => setIndex(index + 1)}>
            {t(
              isLast
                ? 'dashboard.pages.cards.detail.close'
                : 'dashboard.pages.cards.reveal.next',
            )}
          </Button>
          {!isLast && (
            <Button variant="soft" color="gray" onClick={close}>
              {t('dashboard.pages.cards.reveal.skip')}
            </Button>
          )}
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}
