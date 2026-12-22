import { Button, Flex } from '@radix-ui/themes';
import { useTranslation } from 'next-i18next/pages';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import { GuestEntryDialog } from '@/features/auth/ui/guest-entry-dialog.component';
import { LoginFormComponent } from '@/features/auth/ui/login-form.component';
import { LandingPublicLayout } from '@/features/landing/ui/landing-public-layout.component';

export default function LoginPageContent() {
  const { t } = useTranslation();

  return (
    <LandingPublicLayout title={t('auth.login_title')} centered>
      <Flex direction="column" align="center" gap="4">
        <ErrorBoundary FallbackComponent={QueryErrorFallback}>
          <LoginFormComponent />
        </ErrorBoundary>
        <GuestEntryDialog
          trigger={
            <Button variant="outline" color="gray">
              {t('auth.guest.open')}
            </Button>
          }
        />
      </Flex>
    </LandingPublicLayout>
  );
}
