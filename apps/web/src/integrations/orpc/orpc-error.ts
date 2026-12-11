/**
 * Utilidades para leer errores tipados del cliente oRPC en mutaciones.
 * La API devuelve códigos como `ALREADY_FOLLOWING`; aquí se extraen de forma segura
 * para mostrar toasts concretos (p. ej. follow/unfollow en perfil).
 */
import { type InferClientErrorUnion, isDefinedError } from '@orpc/client';

import type { client } from '@/integrations/orpc/orpc.client';

type OrpcClientError = InferClientErrorUnion<typeof client>;

/** El error oRPC tipado si es uno de los del contrato (con su `code` y su `data`); si no, `undefined`. */
export function getDefinedOrpcError(error: unknown) {
  // `isDefinedError` estrecha por `Extract<T, …>`: con `unknown` daría `never` y se perdería el `code`.
  const typedError = error as OrpcClientError;

  return isDefinedError(typedError) ? typedError : undefined;
}

/** Devuelve el `code` del error oRPC si es un defined error; si no, `undefined`. */
export function getOrpcErrorCode(error: unknown) {
  return getDefinedOrpcError(error)?.code;
}
