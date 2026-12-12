import { Table, Text } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';

import { useAdminCatalogArcs } from '@/features/admin/catalog/api/use-admin-catalog';

export function AdminArcTable() {
  const { t } = useTranslation(['common', 'serie']);
  const { sagas, arcs, totalExperience } = useAdminCatalogArcs();

  return (
    <>
      <Text as="p" size="2" color="gray" mb="3">
        {t('admin.catalog.summary', {
          sagas: sagas.length,
          arcs: arcs.length,
          episodes: arcs.reduce((sum, arc) => sum + arc.totalEpisodes, 0),
          xp: totalExperience,
        })}
      </Text>

      <Table.Root size="1">
        <Table.Header>
          <Table.Row>
            <Table.ColumnHeaderCell>
              {t('admin.catalog.arc')}
            </Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>
              {t('admin.catalog.saga')}
            </Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell>
              {t('admin.catalog.type')}
            </Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell justify="end">
              {t('admin.catalog.first_episode')}
            </Table.ColumnHeaderCell>
            <Table.ColumnHeaderCell justify="end">
              {t('admin.catalog.episodes')}
            </Table.ColumnHeaderCell>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {arcs.map(arc => (
            <Table.Row key={arc.slug}>
              <Table.RowHeaderCell>
                <Link
                  href={`/dashboard/admin/catalog/${arc.slug}`}
                  className="text-highlight underline-offset-2 hover:underline"
                >
                  {t(`arcs.${arc.slug}.name`, {
                    ns: 'serie',
                    defaultValue: '',
                  })}
                </Link>
              </Table.RowHeaderCell>
              <Table.Cell>
                {t(`sagas.${arc.sagaSlug}.name`, {
                  ns: 'serie',
                  defaultValue: '',
                })}
              </Table.Cell>
              <Table.Cell>{t(`serie.episode_type.${arc.type}`)}</Table.Cell>
              <Table.Cell justify="end">{arc.firstEpisode}</Table.Cell>
              <Table.Cell justify="end">{arc.totalEpisodes}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </>
  );
}
