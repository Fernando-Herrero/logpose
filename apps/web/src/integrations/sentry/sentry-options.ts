import type { BrowserOptions } from '@sentry/nextjs';

/** Lo común al navegador y al servidor de Next. Sin `NEXT_SENTRY_DSN` no se envía nada. */
export const sentryOptions = {
  dsn: process.env.NEXT_SENTRY_DSN,
  // Por defecto lo recoge todo: aquí, ningún dato de quien usa la app.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    stackFrameVariables: false,
  },
} satisfies BrowserOptions;
