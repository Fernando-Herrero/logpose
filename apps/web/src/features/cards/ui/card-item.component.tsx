import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { Box, Flex, Text } from '@radix-ui/themes';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import type { PointerEvent } from 'react';
import type * as z from 'zod/v4';

import { isMotionDisabled } from '@/integrations/gsap/motion';

type CardItemProps = {
  card: z.infer<typeof cardSchema>;
  unlocked: boolean;
};

/** Directo al estilo, sin `useState`: así mover el ratón no vuelve a pintar React. */
function followPointer({
  currentTarget,
  clientX,
  clientY,
}: PointerEvent<HTMLLIElement>) {
  if (isMotionDisabled()) return;
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  currentTarget.style.setProperty('--x', String((clientX - left) / width));
  currentTarget.style.setProperty('--y', String((clientY - top) / height));
  currentTarget.style.setProperty('--shine', '1');
}

export function CardItem({ card, unlocked }: CardItemProps) {
  const { t } = useTranslation(['common', 'cards']);

  if (!unlocked) {
    return (
      <li>
        <Flex
          align="center"
          justify="center"
          className="card-back border-raised aspect-5/7 rounded-xl border-6"
        >
          <Box className="bg-page rounded-lg px-2 py-1 text-center">
            <Text as="p" size="2" className="text-highlight">
              {t('dashboard.pages.cards.episode', { number: card.episode })}
            </Text>
            <Text as="p" size="1" className="text-foreground/65">
              {t('dashboard.pages.cards.locked')}
            </Text>
          </Box>
        </Flex>
      </li>
    );
  }

  return (
    <li
      onPointerMove={followPointer}
      onPointerLeave={event => event.currentTarget.removeAttribute('style')}
    >
      <Flex
        direction="column"
        gap="2"
        p="2"
        data-rarity={card.rarity}
        className="card-frame aspect-5/7 rounded-xl"
      >
        <Box className="relative flex-1 overflow-hidden rounded-md">
          {/* Ya son webp pequeños: optimizarlos otra vez no ahorra nada. */}
          <Image
            src={`/cards/${card.slug}.webp`}
            alt=""
            fill
            unoptimized
            className="object-cover object-top"
          />
        </Box>
        <Box className="bg-deep/90 rounded-md px-2 py-1">
          <Text as="p" size="1" weight="bold">
            {t(`${card.slug}.name`, { ns: 'cards', defaultValue: card.slug })}
          </Text>
          <Text as="p" size="1" className="text-foreground/75">
            {t(`dashboard.pages.cards.rarity.${card.rarity}`)}
          </Text>
        </Box>
      </Flex>
    </li>
  );
}
