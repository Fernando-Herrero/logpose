import { reportToSentry } from '@/integrations/sentry/report-to-sentry';

window.addEventListener('error', ({ error }) => {
  // Sin `error` es un script de otro origen (una extensión): no dice qué ha fallado.
  if (error) reportToSentry(error);
});
window.addEventListener('unhandledrejection', ({ reason }) =>
  reportToSentry(reason),
);
