import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { Box, Flex, Text } from '@radix-ui/themes';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

type Card = z.infer<typeof cardSchema>;

type CardPosterProps = {
  card: Card;
  bounty?: Card['bounties'][number];
};

/** El cartel de «Se busca» o, si aún no se le conoce recompensa, el mismo papel sin buscarlo. Los tamaños van en `cqw`, proporcionales al ancho de la carta. */
export function CardPoster({ card, bounty }: CardPosterProps) {
  const { t, i18n } = useTranslation(['common', 'cards']);

  return (
    <Flex
      as="span"
      direction="column"
      align="center"
      className="card-poster aspect-5/7 rounded-xl text-center font-serif leading-none font-bold"
    >
      {bounty && (
        <span lang="en" className="text-[18cqw] tracking-widest">
          WANTED
        </span>
      )}
      <Box
        as="span"
        display="block"
        className="border-shade relative my-[2cqw] w-full flex-1 border-2"
      >
        <Image
          src={`/cards/${card.slug}.webp`}
          alt=""
          fill
          unoptimized
          className="object-cover object-top sepia-50"
        />
      </Box>
      {bounty && (
        <span lang="en" className="text-[6cqw] tracking-wider">
          DEAD OR ALIVE
        </span>
      )}
      <Text className="my-[2cqw] text-[8cqw] leading-tight text-balance uppercase">
        {t(`${card.slug}.name`, { ns: 'cards', defaultValue: card.slug })}
      </Text>
      {bounty ? (
        <span className="text-[11cqw] whitespace-nowrap">
          <span aria-hidden>฿ </span>
          {bounty.amount?.toLocaleString(i18n.language) ?? '???'}
        </span>
      ) : (
        <span className="text-[6cqw]">
          {t('dashboard.pages.cards.detail.no_bounty')}
        </span>
      )}
    </Flex>
  );
}
