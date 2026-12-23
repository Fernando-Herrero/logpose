import * as Sentry from '@sentry/node';

// Se importa antes que nada en `main.ts` y `worker.ts`. El DSN lo lee de `SENTRY_DSN`; sin él no envía nada.
Sentry.init({
  // Solo errores: nada de instrumentar librerías para medir tiempos.
  enableRuntimeChannelInjection: false,
  integrations: [
    Sentry.httpIntegration({ sessions: false }),
    // Por defecto solo avisa y el proceso sigue vivo a medias; así se cierra, como sin Sentry, y Docker lo relanza.
    Sentry.onUnhandledRejectionIntegration({ mode: 'strict' }),
  ],
  // Por defecto lo recoge todo: aquí, ningún dato de quien usa la app.
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    databaseQueryData: false,
    stackFrameVariables: false,
  },
});
