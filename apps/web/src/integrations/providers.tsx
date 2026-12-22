/** Providers de toda la app, usados en `_app.page.tsx`. */
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/router';
import { type ComponentProps, type PropsWithChildren, useEffect } from 'react';
import { Toaster } from 'sonner';

import { useApplyAccessibilityPreferences } from '@/features/settings/use-apply-accessibility';
import RadixThemesProvider from '@/integrations/radix-themes/radix-themes.provider';
import TanStackQueryProvider from '@/integrations/tanstack-query/tanstack-query.provider';

/** El dashboard pide datos a `/api` y pinta horas locales: solo puede montarse en el navegador. */
const BrowserOnly = dynamic(
  () => Promise.resolve(({ children }: PropsWithChildren) => children),
  { ssr: false },
);

export default function Providers({
  children,
  dehydratedState,
}: ComponentProps<typeof TanStackQueryProvider>) {
  const isDashboard = useRouter().pathname.startsWith('/dashboard');

  // Los efectos de un padre corren tras los de sus hijos: aquí GSAP ya ha colocado sus elementos.
  useEffect(() => {
    delete document.documentElement.dataset.motionPending;
  }, []);

  return (
    <TanStackQueryProvider dehydratedState={dehydratedState}>
      <SessionEffects />
      <RadixThemesProvider>
        {isDashboard ? <BrowserOnly>{children}</BrowserOnly> : children}
        {/* 5: un salto grande de progreso avisa del nivel y de hasta 4 avatares a la vez. */}
        <Toaster
          position="top-right"
          theme="dark"
          richColors
          closeButton
          visibleToasts={5}
        />
        {process.env.NODE_ENV === 'development' ? (
          <ReactQueryDevtools initialIsOpen={false} />
        ) : null}
      </RadixThemesProvider>
    </TanStackQueryProvider>
  );
}

/** Dentro de TanStack Query, porque lee la sesión. */
function SessionEffects() {
  useApplyAccessibilityPreferences();

  /** Limpieza legacy v2: auth v3 usa cookies HTTP-only, no `localStorage.token`. */
  useEffect(() => {
    localStorage.removeItem('token');
  }, []);

  return null;
}
