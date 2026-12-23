import { ORPCError } from '@orpc/client';

/** Avisa a Sentry de un fallo del navegador. El SDK pesa ~64 kB y se baja con el primer fallo, no al abrir la web. */
export function reportToSentry(error: unknown) {
  // Los `ORPCError` son respuestas de la API, que ya avisa de los suyos.
  if (!process.env.NEXT_SENTRY_DSN || error instanceof ORPCError) return;

  import('@/integrations/sentry/sentry-browser')
    .then(({ captureBrowserError }) => captureBrowserError(error))
    // Si no se puede bajar, este rechazo volvería a entrar aquí y se repetiría sin fin.
    .catch(() => undefined);
}
