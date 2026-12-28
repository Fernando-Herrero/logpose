import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { Box, Flex, Text } from '@radix-ui/themes';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import type { PointerEvent } from 'react';
import type * as z from 'zod/v4';

import { followDevice } from '@/features/cards/follow-device';
import { isMotionDisabled } from '@/integrations/gsap/motion';

type CardFaceProps = {
  card: z.infer<typeof cardSchema>;
  unlocked: boolean;
  large?: boolean;
};

/** Directo al estilo, sin `useState`: así mover el ratón no vuelve a pintar React. */
function followPointer({
  currentTarget,
  clientX,
  clientY,
}: PointerEvent<HTMLElement>) {
  if (isMotionDisabled()) return;
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty('--x', String((clientX - left) / width));
  currentTarget.style.setProperty('--y', String((clientY - top) / height));
  currentTarget.style.setProperty('--shine', '1');
}

/** Todo son `span` porque en la galería va dentro de un botón, que no admite `div` ni `p`. */
export function CardFace({ card, unlocked, large = false }: CardFaceProps) {
  const { t } = useTranslation(['common', 'cards']);
  const titleSize = large ? '4' : unlocked ? '1' : '2';
  const detailSize = large ? '2' : '1';

  if (!unlocked) {
    return (
      <Flex
        as="span"
        align="center"
        justify="center"
        className="card-back border-raised aspect-5/7 rounded-xl border-6"
      >
        <Flex
          as="span"
          direction="column"
          className="bg-page rounded-lg px-2 py-1 text-center"
        >
          <Text size={titleSize} className="text-highlight">
            {t('dashboard.pages.cards.episode', { number: card.episode })}
          </Text>
          <Text size={detailSize} className="text-foreground/65">
            {t('dashboard.pages.cards.locked')}
          </Text>
        </Flex>
      </Flex>
    );
  }

  return (
    <Box
      as="span"
      display="block"
      ref={large ? followDevice : undefined}
      onPointerMove={followPointer}
      onPointerLeave={event => event.currentTarget.removeAttribute('style')}
    >
      <Flex
        as="span"
        direction="column"
        gap="2"
        p="2"
        data-rarity={card.rarity}
        className="card-frame aspect-5/7 rounded-xl"
      >
        <Box
          as="span"
          display="block"
          className="relative flex-1 overflow-hidden rounded-md"
        >
          {/* Ya son webp pequeños: optimizarlos otra vez no ahorra nada. */}
          <Image
            src={`/cards/${card.slug}.webp`}
            alt=""
            fill
            unoptimized
            className="object-cover object-top"
          />
        </Box>
        <Flex
          as="span"
          direction="column"
          className="bg-deep/90 rounded-md px-2 py-1"
        >
          <Text size={titleSize} weight="bold">
            {t(`${card.slug}.name`, { ns: 'cards', defaultValue: card.slug })}
          </Text>
          <Text size={detailSize} className="text-foreground/75">
            {t(`dashboard.pages.cards.rarity.${card.rarity}`)}
          </Text>
        </Flex>
      </Flex>
    </Box>
  );
}
