import * as Sentry from '@sentry/nextjs';

import { sentryOptions } from '@/integrations/sentry/sentry-options';

export function register() {
  Sentry.init({
    ...sentryOptions,
    // Solo errores: estas dos cuentan peticiones y arranques.
    integrations: defaults =>
      defaults.filter(
        ({ name }) => name !== 'Http' && name !== 'ProcessSession',
      ),
  });
}

export const onRequestError = Sentry.captureRequestError;
