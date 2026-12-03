import { ORPCError } from '@orpc/client';
import { useMutation } from '@tanstack/react-query';
import type { TFunction } from 'i18next';

import { client } from '@/integrations/orpc/orpc.client';

export function useSendContactMessageMutation() {
  return useMutation({
    mutationFn: (input: Parameters<typeof client.contact.create>[0]) =>
      client.contact.create(input),
  });
}

export function getContactErrorMessage(error: unknown, t: TFunction) {
  // Sin respuesta HTTP: `fetch` lanza antes de que oRPC cree un ORPCError.
  if (!(error instanceof ORPCError)) {
    return t('auth.network_error');
  }

  // El límite lo pone Express antes de oRPC: no llega como error del contrato.
  return error.status === 429
    ? t('contact.too_many_messages')
    : t('auth.generic_error');
}
