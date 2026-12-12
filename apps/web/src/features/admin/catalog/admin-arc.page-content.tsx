import { Box, Heading, Skeleton } from '@radix-ui/themes';
import Link from 'next/link';
import { useTranslation } from 'next-i18next/pages';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { Icon } from '@/components/icons/icon';
import { AdminEpisodeTable } from '@/features/admin/catalog/ui/admin-episode-table.component';

export default function AdminArcPageContent({ arcSlug }: { arcSlug: string }) {
  const { t } = useTranslation(['common', 'serie']);

  return (
    <Box className="mx-auto max-w-3xl">
      <Link
        href="/dashboard/admin/catalog"
        className="text-highlight/80 hover:text-highlight mb-4 inline-flex items-center gap-1 text-sm underline-offset-2 hover:underline"
      >
        <Icon.CaretLeft />
        {t('admin.catalog.back')}
      </Link>
      <Heading as="h1" size="5" mb="3" className="text-highlight">
        {t(`arcs.${arcSlug}.name`, { ns: 'serie', defaultValue: arcSlug })}
      </Heading>

      <ErrorBoundary key={arcSlug} FallbackComponent={QueryErrorFallback}>
        <Suspense fallback={<Skeleton height="320px" />}>
          <AdminEpisodeTable arcSlug={arcSlug} />
        </Suspense>
      </ErrorBoundary>
    </Box>
  );
}
