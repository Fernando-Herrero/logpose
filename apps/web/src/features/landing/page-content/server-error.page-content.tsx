import { useTranslation } from 'next-i18next/pages';

import { ErrorScreenComponent } from '@/features/landing/ui/error-screen.component';

export default function ServerErrorPageContent() {
  const { t } = useTranslation();

  return (
    <ErrorScreenComponent
      metaTitle={t('server_error.meta_title')}
      title={t('server_error.title')}
      message={t('server_error.message')}
      // Next sirve la 500 en la misma URL que falló: recargar es volver a intentarlo.
      onRetry={() => window.location.reload()}
    />
  );
}
