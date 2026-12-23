import * as Sentry from '@sentry/nextjs';

import { sentryOptions } from '@/integrations/sentry/sentry-options';

const EXCLUDED_INTEGRATIONS = [
  // Los errores sueltos ya los escucha `instrumentation-client.ts`: con los dos llegarían repetidos.
  'GlobalHandlers',
  // Solo errores: ni contar visitas ni guardar las peticiones previas, que llevan lo que se busca.
  'BrowserSession',
  'Breadcrumbs',
];

Sentry.init({
  ...sentryOptions,
  integrations: defaults =>
    defaults.filter(({ name }) => !EXCLUDED_INTEGRATIONS.includes(name)),
  // La red de quien visita: así lo llama cada navegador. Si cae la API, avisa el monitor.
  ignoreErrors: ['Failed to fetch', 'Load failed', 'NetworkError when'],
});

export const captureBrowserError = (error: unknown) =>
  Sentry.captureException(error, {
    mechanism: { type: 'generic', handled: false },
  });
