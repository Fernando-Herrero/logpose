import { useTranslation } from 'next-i18next/pages';

import { ErrorScreenComponent } from '@/features/landing/ui/error-screen.component';

export default function NotFoundPageContent() {
  const { t } = useTranslation();

  return (
    <ErrorScreenComponent
      metaTitle={t('not_found.meta_title')}
      title={t('not_found.title')}
      message={t('not_found.message')}
    />
  );
}
