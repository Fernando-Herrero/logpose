import { Dialog, IconButton } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import type { ComponentProps } from 'react';

import { CardDetail } from '@/features/cards/ui/card-detail.component';
import { CardFace } from '@/features/cards/ui/card-face.component';

/** Cada carta lleva su modal: así, al cerrarlo, Radix devuelve el foco a la carta pulsada. */
export function CardItem(props: ComponentProps<typeof CardDetail>) {
  const { t } = useTranslation();
  const { initialCard, lastWatchedEpisode } = props;

  return (
    <li>
      <Dialog.Root>
        <Dialog.Trigger>
          <button
            type="button"
            className="focus-visible:outline-highlight block w-full cursor-pointer rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            <CardFace
              card={initialCard}
              unlocked={initialCard.episode <= lastWatchedEpisode}
            />
          </button>
        </Dialog.Trigger>
        <Dialog.Content
          maxWidth="760px"
          // Arriba y no centrado: así la carta no se mueve al cambiar el alto
          align="start"
          className="border-highlight/20 bg-page border"
        >
          <Dialog.Close>
            <IconButton
              variant="ghost"
              color="gray"
              className="absolute top-4 right-4 z-2"
              aria-label={t('dashboard.pages.cards.detail.close')}
            >
              <span aria-hidden>✕</span>
            </IconButton>
          </Dialog.Close>
          <CardDetail {...props} />
        </Dialog.Content>
      </Dialog.Root>
    </li>
  );
}
