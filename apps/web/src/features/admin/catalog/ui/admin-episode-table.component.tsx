import { Table } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';

import { useAdminCatalogEpisodes } from '@/features/admin/catalog/api/use-admin-catalog';
import { getChapterRanges } from '@/features/serie/serie.selectors';
import { useLocale } from '@/integrations/next-i18next/use-locale';

export function AdminEpisodeTable({ arcSlug }: { arcSlug: string }) {
  const { t } = useTranslation();
  const list = new Intl.ListFormat(useLocale());
  const { episodes, texts } = useAdminCatalogEpisodes(arcSlug);

  return (
    <Table.Root size="1">
      <Table.Header>
        <Table.Row>
          <Table.ColumnHeaderCell justify="end">
            {t('admin.catalog.number')}
          </Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>
            {t('admin.catalog.episode')}
          </Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>
            {t('admin.catalog.type')}
          </Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>
            {t('admin.catalog.chapters')}
          </Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell>
            {t('admin.catalog.events')}
          </Table.ColumnHeaderCell>
          <Table.ColumnHeaderCell justify="end">XP</Table.ColumnHeaderCell>
        </Table.Row>
      </Table.Header>
      <Table.Body>
        {episodes.map(episode => (
          <Table.Row key={episode.number}>
            <Table.Cell justify="end">{episode.number}</Table.Cell>
            <Table.RowHeaderCell>
              {texts.episodes[episode.number]?.name}
            </Table.RowHeaderCell>
            <Table.Cell>{t(`serie.episode_type.${episode.type}`)}</Table.Cell>
            <Table.Cell>
              {list.format(getChapterRanges(episode.adaptsChapters))}
            </Table.Cell>
            <Table.Cell>
              {episode.events.length > 0 ? (
                <ul className="m-0 list-none p-0">
                  {episode.events.map(slug => (
                    <li key={slug}>{texts.events[slug]}</li>
                  ))}
                </ul>
              ) : null}
            </Table.Cell>
            <Table.Cell justify="end">{episode.experience}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table.Root>
  );
}
