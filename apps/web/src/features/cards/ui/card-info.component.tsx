import type { cardSchema } from '@logpose/contracts/common/card.schemas';
import { DataList, Dialog } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import type * as z from 'zod/v4';

type CardInfoProps = {
  card: z.infer<typeof cardSchema>;
  unlocked: boolean;
  lastWatchedEpisode: number;
};

/** La ficha. Lleva el título y la descripción del modal, así que solo vale dentro de uno. */
export function CardInfo({
  card,
  unlocked,
  lastWatchedEpisode,
}: CardInfoProps) {
  const { t } = useTranslation(['common', 'cards']);

  return (
    <DataList.Root
      orientation="vertical"
      size="3"
      className="max-sm:grid max-sm:grid-cols-2"
    >
      <DataList.Item className="max-sm:col-span-2">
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
      <DataList.Item className="max-sm:col-span-2">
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
          {unlocked ? t(`dashboard.pages.cards.rarity.${card.rarity}`) : '???'}
        </DataList.Value>
      </DataList.Item>
    </DataList.Root>
  );
}
