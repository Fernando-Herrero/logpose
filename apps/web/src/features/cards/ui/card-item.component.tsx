import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { Badge, Box, Flex, Text } from '@radix-ui/themes';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

type CardItemProps = {
  card: z.infer<typeof cardSchema>;
  unlocked: boolean;
};

const RARITY_COLOR = {
  common: 'gray',
  uncommon: 'green',
  rare: 'blue',
  legendary: 'amber',
} as const;

export function CardItem({ card, unlocked }: CardItemProps) {
  const { t } = useTranslation(['common', 'cards']);

  if (!unlocked) {
    return (
      <li>
        <Flex
          align="center"
          justify="center"
          className="card-back border-highlight/15 aspect-5/7 rounded-xl border"
        >
          <Text
            size="2"
            className="text-highlight bg-page rounded-lg px-2 py-1"
          >
            {t('dashboard.pages.cards.episode', { number: card.episode })}
          </Text>
        </Flex>
        <Text as="p" size="2" mt="2" className="text-foreground/50">
          {t('dashboard.pages.cards.locked')}
        </Text>
      </li>
    );
  }

  return (
    <li>
      <Box className="border-highlight/40 relative aspect-5/7 overflow-hidden rounded-xl border">
        {/* Ya son webp pequeños: optimizarlos otra vez no ahorra nada. */}
        <Image
          src={`/cards/${card.slug}.webp`}
          alt=""
          fill
          unoptimized
          className="object-cover"
        />
      </Box>
      <Text as="p" size="2" weight="medium" mt="2" mb="1">
        {t(`${card.slug}.name`, { ns: 'cards', defaultValue: card.slug })}
      </Text>
      <Badge color={RARITY_COLOR[card.rarity]} size="1">
        {t(`dashboard.pages.cards.rarity.${card.rarity}`)}
      </Badge>
    </li>
  );
}
