import type { updatePreferencesSchema } from '@logpose/contracts/features/users/schemas';
import { ORPCError } from '@orpc/client';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useRouter } from 'next/router';
import { useTranslation } from 'next-i18next/pages';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import type * as z from 'zod/v4';

import { authKeys } from '@/features/auth/api/auth.keys';
import {
  type SessionUser,
  useSessionUserWriter,
} from '@/features/auth/api/session-user';
import { getAuthenticatedHomePath } from '@/features/auth/auth-routes';
import type { RegisterFormValues } from '@/features/auth/register-form.schema';
import { applyAccessibilityPreferences } from '@/features/settings/use-apply-accessibility';
import { client } from '@/integrations/orpc/orpc.client';
import { getOrpcErrorCode } from '@/integrations/orpc/orpc-error';
import { allQueriesOptions } from '@/integrations/tanstack-query/queries-options';

type UpdatePreferencesBody = z.infer<typeof updatePreferencesSchema>;

export function getAuthErrorMessage(error: unknown, t: TFunction): string {
  switch (getOrpcErrorCode(error)) {
    case 'DUPLICATE_ACCOUNT':
      return t('auth.errors.DUPLICATE_ACCOUNT');
    case 'ALREADY_AUTHENTICATED':
      return t('auth.errors.ALREADY_AUTHENTICATED');
    case 'INVALID_CREDENTIALS':
      return t('auth.errors.INVALID_CREDENTIALS');
    case 'UNAUTHORIZED':
      return t('auth.errors.UNAUTHORIZED');
    case 'USER_NOT_FOUND':
      return t('auth.errors.USER_NOT_FOUND');
    case 'INVALID_CURRENT_PASSWORD':
      return t('auth.errors.INVALID_CURRENT_PASSWORD');
  }

  // Sin respuesta HTTP (sin red o sin servidor web): `fetch` lanza antes de que oRPC cree un ORPCError.
  if (!(error instanceof ORPCError)) {
    return t('auth.network_error');
  }

  return t('auth.generic_error');
}

function useAuthSubmitFlow() {
  const writeSessionUser = useSessionUserWriter();
  const router = useRouter();
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    if (!isRedirecting) {
      return;
    }

    // `mutation.isPending` vuelve a `false` en cuanto responde el login/register,
    // pero el `router.push()` a /dashboard tarda un poco más (SSR de la página
    // destino) y el botón parecía "colgado" en ese hueco. Mantenemos el estado
    // de carga hasta que la navegación termine — incluyendo `routeChangeError`,
    // por si se aborta a medio camino (p. ej. el usuario navega a otro sitio o
    // el SSR de destino falla), para no dejar el botón en pending para siempre.
    const finish = () => setIsRedirecting(false);

    router.events.on('routeChangeComplete', finish);
    router.events.on('routeChangeError', finish);

    return () => {
      router.events.off('routeChangeComplete', finish);
      router.events.off('routeChangeError', finish);
    };
  }, [isRedirecting, router.events]);

  const onSuccess = (data: { user: SessionUser }) => {
    writeSessionUser(data.user);
    setIsRedirecting(true);
    void router.push(getAuthenticatedHomePath(data.user));
  };

  return { onSuccess, isRedirecting };
}

export function useLoginMutation() {
  const { onSuccess, isRedirecting } = useAuthSubmitFlow();

  const mutation = useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      client.auth.login(input),
    onSuccess,
  });

  return { ...mutation, isRedirecting };
}

/** Cuenta recién creada con su progreso inicial: el registro y el invitado lo guardan igual. */
async function withInitialProgress(
  session: { user: SessionUser },
  episode: number,
  t: TFunction,
) {
  if (!episode) {
    return session;
  }

  // La cuenta ya existe: si el progreso falla se entra con 0 y se corrige desde la serie.
  const progress = await client.progress
    .set({ lastWatchedEpisode: episode })
    .catch(() => null);

  if (!progress) {
    toast.error(t('serie.progress_error'));
    return session;
  }

  return {
    user: {
      ...session.user,
      lastWatchedEpisode: progress.after.lastWatchedEpisode,
      experience: progress.after.experience,
    },
  };
}

export function useRegisterMutation() {
  const { onSuccess, isRedirecting } = useAuthSubmitFlow();
  const { t } = useTranslation();

  const mutation = useMutation({
    mutationFn: async (input: RegisterFormValues) => {
      const {
        confirmPassword: _confirmPassword,
        lastWatchedEpisode,
        ...payload
      } = input;
      const session = await client.auth.register(payload);

      return withInitialProgress(session, Number(lastWatchedEpisode), t);
    },
    onSuccess,
  });

  return { ...mutation, isRedirecting };
}

export function useGuestMutation() {
  const { onSuccess, isRedirecting } = useAuthSubmitFlow();
  const { t } = useTranslation();

  const mutation = useMutation({
    mutationFn: async (episode: number) =>
      withInitialProgress(await client.auth.guest(), episode, t),
    onSuccess,
  });

  return { ...mutation, isRedirecting };
}

export function useLogoutMutation(redirectTo = '/login') {
  const queryClient = useQueryClient();
  const router = useRouter();

  return useMutation({
    mutationFn: () => client.auth.logout(),
    onSettled: async () => {
      await queryClient.cancelQueries({ queryKey: authKeys.all });
      await router.push(redirectTo);
      // Todo, no solo la sesión: quien entre después en esta pestaña no debe ver datos del anterior.
      queryClient.removeQueries();
      applyAccessibilityPreferences(null);
    },
  });
}

export function useDeleteAccountMutation() {
  const logout = useLogoutMutation();

  return useMutation({
    mutationFn: (userId: string) =>
      client.users.delete({ params: { id: userId } }),
    onSuccess: () => {
      logout.mutate();
    },
  });
}

export function useVerifyAccountMutation() {
  const writeSessionUser = useSessionUserWriter();

  return useMutation({
    mutationFn: (userId: string) =>
      client.users.verify({ params: { id: userId } }),
    onSuccess: result => writeSessionUser(result.user),
  });
}

export function useUnverifyAccountMutation() {
  const writeSessionUser = useSessionUserWriter();

  return useMutation({
    mutationFn: (userId: string) =>
      client.users.unverify({ params: { id: userId } }),
    onSuccess: result => writeSessionUser(result.user),
  });
}

export function useUpdatePreferencesMutation() {
  const writeSessionUser = useSessionUserWriter();

  return useMutation({
    mutationFn: ({
      userId,
      body,
    }: {
      userId: string;
      body: UpdatePreferencesBody;
    }) => client.users.updatePreferences({ params: { id: userId }, body }),
    onSuccess: user => writeSessionUser(user),
  });
}

const SESSION_INVALID_ERROR_CODES = new Set([
  'UNAUTHORIZED',
  'ACCOUNT_SUSPENDED',
  'USER_NOT_FOUND',
]);

function isSessionInvalidError(error: unknown): boolean {
  const code = getOrpcErrorCode(error);

  return code !== undefined && SESSION_INVALID_ERROR_CODES.has(code);
}

export function useAuthSession() {
  const router = useRouter();
  const meQuery = useQuery({
    ...allQueriesOptions.auth.me(),
    enabled: router.pathname.startsWith('/dashboard'),
  });
  const user = meQuery.data;
  const isAdmin = user?.role === 'admin';

  return {
    user,
    isAdmin,
    isLoading: meQuery.isPending,
    isAuthenticated: !!user,
    isSessionInvalid: meQuery.isError && isSessionInvalidError(meQuery.error),
    error: meQuery.isError ? meQuery.error : null,
  };
}
