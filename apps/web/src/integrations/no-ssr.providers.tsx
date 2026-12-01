/**
 * Providers solo cliente (`dynamic` con `ssr: false` en `providers.tsx`).
 * Radix, toasts y devtools usan DOM/portales; no deben renderizarse en SSR.
 */
import { ReactQueryDevtools } from '@tanstack/react-query-devtools';
import { type PropsWithChildren, useEffect } from 'react';
import { Toaster } from 'sonner';

import { useApplyAccessibilityPreferences } from '@/features/settings/use-apply-accessibility';
import RadixThemesProvider from '@/integrations/radix-themes/radix-themes.provider';

export default function NoSSRProviders({ children }: PropsWithChildren) {
  useApplyAccessibilityPreferences();

  /** Limpieza legacy v2: auth v3 usa cookies HTTP-only, no `localStorage.token`. */
  useEffect(() => {
    localStorage.removeItem('token');
  }, []);

  return (
    <RadixThemesProvider>
      {children}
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
  );
}
