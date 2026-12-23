import { Logger } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import { captureException } from '@sentry/node';

const logger = new Logger('ORPC');

export function logOrpcError(error: unknown): void {
  // Un 401 o un 404 son respuestas previstas; ya salen en el registro de peticiones.
  if (error instanceof ORPCError && error.status < 500) return;

  captureException(error);
  logger.error(
    JSON.stringify({
      event: 'orpc.unhandled_error',
      error:
        error instanceof Error
          ? {
              name: error.name,
              message: error.message,
              stack: error.stack,
            }
          : { value: String(error) },
    }),
  );
}
