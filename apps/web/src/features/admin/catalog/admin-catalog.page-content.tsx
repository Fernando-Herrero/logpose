import { Heading, Skeleton } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { Suspense } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { AdminArcTable } from '@/features/admin/catalog/ui/admin-arc-table.component';
import { AdminLayout } from '@/features/admin/ui/admin-layout.component';

export default function AdminCatalogPageContent() {
  const { t } = useTranslation();

  return (
    <AdminLayout>
      <section aria-labelledby="admin-catalog-title">
        <Heading
          as="h2"
          id="admin-catalog-title"
          size="4"
          mb="3"
          className="text-highlight"
        >
          {t('admin.catalog.title')}
        </Heading>

        <ErrorBoundary FallbackComponent={QueryErrorFallback}>
          <Suspense fallback={<Skeleton height="480px" />}>
            <AdminArcTable />
          </Suspense>
        </ErrorBoundary>
      </section>
    </AdminLayout>
  );
}
