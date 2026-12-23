import { Injectable } from '@nestjs/common';
import { captureException } from '@sentry/node';

import { PollingWorker } from '../../integrations/worker/polling-worker.js';
import { AccountDeletionService } from './account-deletion.service.js';
import { UsersPersistence } from './users.persistence.js';

/** Borra las cuentas de invitado caducadas, con todo lo que cuelga de ellas. */
@Injectable()
export class GuestCleanupWorker extends PollingWorker {
  protected readonly pollMs = 60_000;

  constructor(
    private readonly users: UsersPersistence,
    private readonly accountDeletion: AccountDeletionService,
  ) {
    super();
  }

  async processPending(now = new Date()) {
    for (const id of await this.users.findExpiredGuestIds(now)) {
      if (this.stopped) return;

      try {
        // Como si el invitado borrase su propia cuenta.
        await this.accountDeletion.delete(id, {
          kind: 'user',
          id,
          role: 'user',
        });
      } catch (error) {
        // Sigue caducado: la pasada siguiente lo reintenta.
        captureException(error);
        this.logger.error(`guest ${id}: ${String(error)}`);
      }
    }
  }
}
