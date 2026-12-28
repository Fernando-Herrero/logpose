import { Button, Dialog, Flex } from '@radix-ui/themes';
import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { useState } from 'react';

import { getCardsToReveal } from '@/features/cards/cards.selectors';
import { CardFace } from '@/features/cards/ui/card-face.component';
import { CardRevealFlip } from '@/features/cards/ui/card-reveal-flip.component';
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
  const [flipped, setFlipped] = useState(false);
  const { data } = useQuery({
    ...allQueriesOptions.cards.list(),
    enabled: lastWatchedEpisode > revealedUpTo,
  });

  // Al volver atrás, esas cartas se vuelven a bloquear y se revelarán otra vez
  if (lastWatchedEpisode < revealedUpTo) setRevealedUpTo(lastWatchedEpisode);

  const { featured, rest } = getCardsToReveal(
    data?.cards ?? [],
    revealedUpTo,
    lastWatchedEpisode,
  );
  if (featured.length === 0) return null;

  // Tras la última no hay carta: es el resumen con el resto, si lo hay
  const card = featured[index];
  const isLast = index === featured.length - (rest.length > 0 ? 0 : 1);
  const goTo = (nextIndex: number) => {
    setIndex(nextIndex);
    setFlipped(false);
  };
  const close = () => {
    setRevealedUpTo(lastWatchedEpisode);
    goTo(0);
  };
  const advance = () => {
    if (card && !flipped) setFlipped(true);
    else if (isLast) close();
    else goTo(index + 1);
  };

  return (
    <Dialog.Root open onOpenChange={close}>
      <Dialog.Content
        maxWidth={card ? '360px' : '600px'}
        maxHeight="85dvh"
        aria-describedby={undefined}
        className="border-highlight/20 bg-page isolate border"
        // Sin botón que lo abriera, el foco vuelve al contenido de la página
        onCloseAutoFocus={event => {
          event.preventDefault();
          document.getElementById('main')?.focus({ preventScroll: true });
        }}
      >
        <Dialog.Title
          align="center"
          aria-live="polite"
          className="text-highlight"
        >
          {card
            ? t('dashboard.pages.cards.reveal.title', {
                count: featured.length,
                current: index + 1,
              })
            : t('dashboard.pages.cards.reveal.summary', { count: rest.length })}
        </Dialog.Title>
        {card ? (
          <CardRevealFlip
            key={card.slug}
            card={card}
            flipped={flipped}
            onFlip={() => setFlipped(true)}
          />
        ) : (
          <Flex asChild wrap="wrap" justify="center" gap="3">
            <ul className="m-0 list-none p-0">
              {rest.map(restCard => (
                <li
                  key={restCard.slug}
                  className="w-[calc((100%-0.75rem)/2)] sm:w-[calc((100%-1.5rem)/3)]"
                >
                  <CardFace card={restCard} unlocked />
                </li>
              ))}
            </ul>
          </Flex>
        )}
        {/* Pegado abajo: en el resumen, «Cerrar» queda a mano sin bajar por todas las cartas */}
        <Flex
          justify="center"
          gap="3"
          mt="2"
          py="3"
          className={
            card
              ? undefined
              : 'bg-page sticky -bottom-(--dialog-content-padding) z-2 -mx-(--dialog-content-padding) -mb-(--dialog-content-padding)'
          }
        >
          {/* El primero, porque Radix le da el foco al abrir */}
          <Button onClick={advance}>
            {t(
              card && !flipped
                ? 'dashboard.pages.cards.reveal.flip'
                : isLast
                  ? 'dashboard.pages.cards.detail.close'
                  : 'dashboard.pages.cards.reveal.next',
            )}
          </Button>
          {!isLast && (
            <Button variant="soft" color="gray" onClick={close}>
              {t('dashboard.pages.cards.reveal.skip')}
            </Button>
          )}
          {!card && (
            <Button asChild variant="soft" color="gray">
              <Link href="/dashboard/cards">
                {t('dashboard.pages.cards.reveal.gallery')}
              </Link>
            </Button>
          )}
        </Flex>
      </Dialog.Content>
    </Dialog.Root>
  );
}
