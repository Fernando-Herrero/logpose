import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { Box, Flex, Heading } from '@radix-ui/themes';
import Image from 'next/image';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

type Card = z.infer<typeof cardSchema>;

type CardReelProps = {
  cards: Card[];
  current: Card;
  onSelect: (card: Card) => void;
};

/** Con `scrollLeft` y no `scrollIntoView`, que en móvil bajaría también el modal. */
function centerCurrent(list: HTMLUListElement | null) {
  const current = list?.querySelector<HTMLElement>('[aria-current=true]');
  if (!list || !current) return;
  list.scrollLeft =
    current.offsetLeft -
    list.offsetLeft -
    (list.clientWidth - current.offsetWidth) / 2;
}

/** Las cartas de un personaje en miniatura: al pulsar una, pasa a ser la grande. */
export function CardReel({ cards, current, onSelect }: CardReelProps) {
  const { t } = useTranslation(['common', 'cards']);

  return (
    <Box asChild className="min-w-0 sm:col-span-2">
      <section aria-labelledby="card-reel-title">
        <Heading
          as="h2"
          id="card-reel-title"
          size="2"
          weight="regular"
          mb="2"
          className="text-foreground/75"
        >
          {t('dashboard.pages.cards.detail.reel')}
        </Heading>
        <Flex asChild gap="3" p="1" pb="3" className="overflow-x-auto">
          <ul ref={centerCurrent} className="m-0 list-none">
            {cards.map(card => (
              <li key={card.slug} className="shrink-0">
                <button
                  type="button"
                  aria-label={t(`${card.slug}.name`, {
                    ns: 'cards',
                    defaultValue: card.slug,
                  })}
                  aria-current={card.slug === current.slug}
                  onClick={() => onSelect(card)}
                  className="focus-visible:outline-highlight block cursor-pointer rounded-lg opacity-50 transition-opacity hover:opacity-100 focus-visible:outline-2 aria-current:opacity-100"
                >
                  <Box
                    as="span"
                    display="block"
                    data-rarity={card.rarity}
                    className="card-frame aspect-5/7 w-20 rounded-lg p-1"
                  >
                    <Image
                      src={`/cards/${card.slug}.webp`}
                      alt=""
                      width={72}
                      height={104}
                      unoptimized
                      className="size-full rounded-sm object-cover object-top"
                    />
                  </Box>
                </button>
              </li>
            ))}
          </ul>
        </Flex>
      </section>
    </Box>
  );
}
