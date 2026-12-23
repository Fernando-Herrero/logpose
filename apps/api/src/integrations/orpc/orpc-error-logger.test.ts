import { Logger } from '@nestjs/common';
import { ORPCError } from '@orpc/server';
import { captureException } from '@sentry/node';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { logOrpcError } from './orpc-error-logger.js';

vi.mock('@sentry/node', () => ({ captureException: vi.fn() }));

beforeEach(() => {
  vi.mocked(captureException).mockClear();
  vi.spyOn(Logger.prototype, 'error').mockReturnValue(undefined);
});

describe('logOrpcError', () => {
  it('una respuesta prevista (401, 404) no avisa', () => {
    logOrpcError(new ORPCError('UNAUTHORIZED'));
    logOrpcError(new ORPCError('NOT_FOUND'));

    expect(captureException).not.toHaveBeenCalled();
  });

  it('un fallo inesperado avisa, también si oRPC lo envuelve en un 500', () => {
    const errors = [new Error('boom'), new ORPCError('INTERNAL_SERVER_ERROR')];
    errors.forEach(logOrpcError);

    expect(vi.mocked(captureException).mock.calls).toEqual(
      errors.map(error => [error]),
    );
  });
});
