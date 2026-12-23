import '@/styles/globals.css';

import type { DehydratedState } from '@tanstack/react-query';
import type { NextPage } from 'next';
import type { AppProps } from 'next/app';
import { appWithTranslation } from 'next-i18next/pages';
import type { ReactElement, ReactNode } from 'react';
import { ErrorBoundary } from 'react-error-boundary';

import { QueryErrorFallback } from '@/components/error-boundary/query-error-fallback';
import Providers from '@/integrations/providers';

export type NextPageWithLayout<P = unknown, IP = P> = NextPage<P, IP> & {
  getLayout?: (page: ReactElement) => ReactNode;
};

type AppPropsWithLayout = AppProps<{
  dehydratedState?: DehydratedState;
}> & {
  Component: NextPageWithLayout;
};

function App({ Component, pageProps, router }: AppPropsWithLayout) {
  const getLayout = Component.getLayout ?? (page => page);

  return (
    <Providers dehydratedState={pageProps.dehydratedState}>
      {/* Lo que no recoge la página: sin esto, Next deja una pantalla en blanco con un texto en inglés. */}
      <ErrorBoundary
        FallbackComponent={QueryErrorFallback}
        resetKeys={[router.asPath]}
      >
        {getLayout(<Component {...pageProps} />)}
      </ErrorBoundary>
    </Providers>
  );
}

export default appWithTranslation(App);
